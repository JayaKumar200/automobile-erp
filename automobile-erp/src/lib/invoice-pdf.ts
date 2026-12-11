import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { calculateLineItemTotals } from '@/data/invoices-data'
import defaultOfficeLogo from '@/assets/automobile-office-logo.jpeg?inline'
import type { InvoiceRecord } from '@/types/invoices'
import type { OfficeSettings } from '@/types/settings'

export interface InvoiceTaxBreakdown {
  isInterState: boolean
  taxableAmount: number
  cgstAmount: number
  sgstAmount: number
  igstAmount: number
  totalTaxAmount: number
}

const TAMIL_NADU_KEYWORDS = [
  'tamil nadu',
  'tamilnadu',
  'chennai',
  'coimbatore',
  'madurai',
  'trichy',
  'tiruchirappalli',
  'salem',
  'tirunelveli',
  'erode',
  'vellore',
  'thoothukudi',
  'thanjavur',
  'hosur',
  'tiruppur',
  'kanchipuram',
  'nagercoil',
  'karur',
  'dindigul',
  'cuddalore',
]

const OTHER_INDIAN_STATE_KEYWORDS = [
  'karnataka',
  'bengaluru',
  'bangalore',
  'mysuru',
  'mysore',
  'mangalore',
  'hubli',
  'kerala',
  'kochi',
  'ernakulam',
  'thiruvananthapuram',
  'kozhikode',
  'andhra pradesh',
  'vijayawada',
  'visakhapatnam',
  'tirupati',
  'telangana',
  'hyderabad',
  'warangal',
  'maharashtra',
  'mumbai',
  'pune',
  'nagpur',
  'nashik',
  'delhi',
  'new delhi',
  'noida',
  'gurgaon',
  'gurugram',
  'haryana',
  'gujarat',
  'ahmedabad',
  'surat',
  'vadodara',
  'rajasthan',
  'jaipur',
  'west bengal',
  'kolkata',
  'uttar pradesh',
  'lucknow',
  'punjab',
  'chandigarh',
  'goa',
  'odisha',
  'bhubaneswar',
  'madhya pradesh',
  'indore',
  'bhopal',
  'bihar',
  'patna',
  'assam',
  'guwahati',
  'puducherry',
  'pondicherry',
]

export function detectInterStateSupply(
  billingAddress: string,
  customerGstin: string,
  officeSettings: Pick<OfficeSettings, 'gstin' | 'state'>,
): boolean {
  const officeStateCode = officeSettings.gstin.trim().slice(0, 2) || '33'
  const customerStateCode = customerGstin.trim().slice(0, 2)
  const officeStateLower = (officeSettings.state || 'Tamil Nadu')
    .trim()
    .toLowerCase()
  const billingLower = billingAddress.toLowerCase()

  if (
    /^\d{2}$/.test(officeStateCode) &&
    /^\d{2}$/.test(customerStateCode)
  ) {
    return officeStateCode !== customerStateCode
  }

  const isOfficeTamilNadu =
    officeStateLower.includes('tamil') || officeStateCode === '33'

  if (isOfficeTamilNadu) {
    if (OTHER_INDIAN_STATE_KEYWORDS.some((kw) => billingLower.includes(kw))) {
      return true
    }
    if (TAMIL_NADU_KEYWORDS.some((kw) => billingLower.includes(kw))) {
      return false
    }
    // Check 6-digit Indian pincode: Tamil Nadu pincodes start with 60..64
    const pinMatch = billingLower.match(/\b([1-9]\d{5})\b/)
    if (pinMatch) {
      const prefix = Number(pinMatch[1].slice(0, 2))
      if (prefix >= 60 && prefix <= 64) return false
      return true
    }
    return false
  }

  return !billingLower.includes(officeStateLower)
}

export function computeInvoiceTaxBreakdown(
  invoice: InvoiceRecord,
  officeSettings: OfficeSettings,
): InvoiceTaxBreakdown {
  const isInterState = detectInterStateSupply(
    invoice.billingAddress,
    invoice.customerGstin,
    officeSettings,
  )

  const taxableAmount = Math.max(0, invoice.subtotal - invoice.discountAmount)
  const totalTaxAmount = invoice.gstAmount

  if (isInterState) {
    return {
      isInterState: true,
      taxableAmount,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: totalTaxAmount,
      totalTaxAmount,
    }
  }

  const cgstAmount = Math.round(totalTaxAmount / 2)
  const sgstAmount = totalTaxAmount - cgstAmount
  return {
    isInterState: false,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount: 0,
    totalTaxAmount,
  }
}

function numberToIndianWords(num: number): string {
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ]
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ]

  const twoDigits = (n: number): string => {
    if (n === 0) return ''
    if (n < 20) return ones[n]
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`
  }

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100)
    const rem = n % 100
    if (h === 0) return twoDigits(rem)
    return `${ones[h]} Hundred${rem ? ` ${twoDigits(rem)}` : ''}`
  }

  const whole = Math.round(Math.max(0, num))
  if (whole === 0) return 'Rupees Zero Only'

  const crore = Math.floor(whole / 10000000)
  const lakh = Math.floor((whole % 10000000) / 100000)
  const thousand = Math.floor((whole % 100000) / 1000)
  const rest = whole % 1000

  const parts: string[] = []
  if (crore) parts.push(`${twoDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`)
  if (rest) parts.push(threeDigits(rest))

  return `Rupees ${parts.join(' ')} Only`
}

function formatInrPdf(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-IN')}`
}

export function formatOfficeAddressLine(
  officeSettings: Pick<
    OfficeSettings,
    'address' | 'city' | 'state' | 'pincode'
  >,
): string {
  const address = [officeSettings.address, officeSettings.city, officeSettings.state]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(', ')
  const pincode = String(officeSettings.pincode || '').trim()
  return [address, pincode].filter(Boolean).join(' - ')
}

export function formatOfficeContactLine(
  officeSettings: Pick<OfficeSettings, 'gstin' | 'phone' | 'email'>,
): string {
  const gstin = String(officeSettings.gstin || '').trim()
  const phone = String(officeSettings.phone || '').trim()
  const email = String(officeSettings.email || '').trim()
  return [
    gstin ? `GSTIN: ${gstin}` : '',
    phone ? `Ph: ${phone}` : '',
    email ? `Email: ${email}` : '',
  ]
    .filter(Boolean)
    .join('  |  ')
}

export function generateInvoicePdf(
  invoice: InvoiceRecord,
  officeSettings: OfficeSettings,
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 12
  const contentWidth = pageWidth - margin * 2
  const tax = computeInvoiceTaxBreakdown(invoice, officeSettings)
  const balanceDue = Math.max(0, invoice.totalAmount - invoice.paidAmount)

  // Brand Palette (#175441)
  const primaryRgb: [number, number, number] = [23, 84, 65]
  const darkRgb: [number, number, number] = [17, 28, 24]
  const mutedRgb: [number, number, number] = [85, 102, 96]
  const softBgRgb: [number, number, number] = [244, 247, 245]
  const borderRgb: [number, number, number] = [217, 226, 221]

  // 1. Top Executive Header Band
  doc.setFillColor(...primaryRgb)
  doc.rect(0, 0, pageWidth, 34, 'F')

  let officeTextX = margin
  let officeLogo = defaultOfficeLogo
  if (
    officeSettings.logoUrl?.startsWith('data:image/png') ||
    officeSettings.logoUrl?.startsWith('data:image/jpeg') ||
    officeSettings.logoUrl?.startsWith('data:image/jpg')
  ) {
    officeLogo = officeSettings.logoUrl
  }
  if (
    officeLogo.startsWith('data:image/png') ||
    officeLogo.startsWith('data:image/jpeg') ||
    officeLogo.startsWith('data:image/jpg')
  ) {
    const format = officeLogo.startsWith('data:image/png') ? 'PNG' : 'JPEG'
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(margin, 6, 18, 18, 2, 2, 'F')
    doc.addImage(officeLogo, format, margin + 1, 7, 16, 16)
    officeTextX = margin + 22
  }

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(officeSettings.organizationName, officeTextX, 12.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  const officeAddressLine = formatOfficeAddressLine(officeSettings)
  const officeContactLine = formatOfficeContactLine(officeSettings)
  if (officeAddressLine) {
    doc.text(doc.splitTextToSize(officeAddressLine, 105), officeTextX, 17.5)
  }
  if (officeContactLine) {
    doc.text(officeContactLine, officeTextX, 26.5)
  }

  // Right side of Header: TAX INVOICE + Invoice Metadata
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('TAX INVOICE', pageWidth - margin, 12, { align: 'right' })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(invoice.invoiceNumber, pageWidth - margin, 18, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(
    `Date: ${invoice.invoiceDate}  |  ${invoice.invoiceType}`,
    pageWidth - margin,
    23,
    { align: 'right' },
  )
  doc.text(
    `Branch: ${invoice.branchName}  |  Status: ${invoice.paymentStatus.toUpperCase()}`,
    pageWidth - margin,
    28,
    { align: 'right' },
  )

  // 2. Billed To & Vehicle / Supply Info Cards (2 columns)
  const cardsY = 40
  const colGap = 5
  const colWidth = (contentWidth - colGap) / 2
  const cardHeight = 31

  // Left Card: Customer Billing Address
  doc.setFillColor(...softBgRgb)
  doc.setDrawColor(...borderRgb)
  doc.roundedRect(margin, cardsY, colWidth, cardHeight, 2, 2, 'FD')

  doc.setTextColor(...primaryRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('BILLED TO (CUSTOMER & BILLING ADDRESS)', margin + 4, cardsY + 5.5)

  doc.setTextColor(...darkRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(invoice.customerName, margin + 4, cardsY + 11)

  doc.setTextColor(...mutedRgb)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  const billingLines = doc.splitTextToSize(invoice.billingAddress, colWidth - 8)
  doc.text(billingLines.slice(0, 2), margin + 4, cardsY + 15.5)
  doc.text(
    `Email: ${invoice.customerEmail}${invoice.customerGstin ? `  |  GSTIN: ${invoice.customerGstin}` : ''}`,
    margin + 4,
    cardsY + 26.5,
  )

  // Right Card: Vehicle & Tax Supply Info
  const rightCardX = margin + colWidth + colGap
  doc.setFillColor(...softBgRgb)
  doc.setDrawColor(...borderRgb)
  doc.roundedRect(rightCardX, cardsY, colWidth, cardHeight, 2, 2, 'FD')

  doc.setTextColor(...primaryRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('VEHICLE & TAX SUPPLY DETAILS', rightCardX + 4, cardsY + 5.5)

  doc.setTextColor(...darkRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.text(
    `${invoice.vehicleNumber}  •  ${invoice.vehicleBrand} ${invoice.vehicleModel}`,
    rightCardX + 4,
    cardsY + 11,
  )

  doc.setTextColor(...mutedRgb)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(
    `Supply Type: ${tax.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}`,
    rightCardX + 4,
    cardsY + 16.5,
  )
  doc.text(
    `Payment Method: ${invoice.paymentMethod}  |  Office: ${officeSettings.officeName}`,
    rightCardX + 4,
    cardsY + 21.5,
  )
  doc.text(
    `Place of Supply: ${officeSettings.state}`,
    rightCardX + 4,
    cardsY + 26.5,
  )

  // 3. Itemized Service & Spare Parts Table
  const tableRows = invoice.items.map((item, idx) => {
    const line = calculateLineItemTotals(item)
    return [
      String(idx + 1),
      item.serviceName,
      String(item.quantity),
      formatInrPdf(item.unitPrice),
      `${item.discountPct}% (${formatInrPdf(line.discountAmount)})`,
      formatInrPdf(line.taxable),
      `${item.gstPct}% (${formatInrPdf(line.gstAmount)})`,
      formatInrPdf(line.total),
    ]
  })

  autoTable(doc, {
    startY: cardsY + cardHeight + 6,
    margin: { left: margin, right: margin },
    head: [
      [
        '#',
        'Service / Spare Part Description',
        'Qty',
        'Unit Price',
        'Discount',
        'Taxable Amt',
        tax.isInterState ? 'IGST' : 'GST',
        'Total',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.6,
      textColor: darkRgb,
      lineColor: borderRgb,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: primaryRgb,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [249, 251, 250],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 52 },
      2: { cellWidth: 10, halign: 'center' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 24, halign: 'right' },
      7: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
    },
  })

  const tableEndY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
    140

  // 4. Bottom Summary & Bank Details (kept strictly on single page)
  const summaryTopY = Math.min(tableEndY + 7, pageHeight - 86)
  const leftBoxWidth = 98
  const rightBoxWidth = contentWidth - leftBoxWidth - 6
  const rightBoxX = margin + leftBoxWidth + 6

  // Left: Amount in Words + Bank Details
  doc.setFillColor(...softBgRgb)
  doc.setDrawColor(...borderRgb)
  doc.roundedRect(margin, summaryTopY, leftBoxWidth, 56, 2, 2, 'FD')

  doc.setTextColor(...primaryRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('AMOUNT IN WORDS', margin + 4, summaryTopY + 5.5)

  doc.setTextColor(...darkRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  const wordsLines = doc.splitTextToSize(
    numberToIndianWords(invoice.totalAmount),
    leftBoxWidth - 8,
  )
  doc.text(wordsLines, margin + 4, summaryTopY + 10.5)

  doc.setDrawColor(...borderRgb)
  doc.line(margin + 4, summaryTopY + 20, margin + leftBoxWidth - 4, summaryTopY + 20)

  doc.setTextColor(...primaryRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('BANK DETAILS FOR PAYMENT', margin + 4, summaryTopY + 25.5)

  doc.setTextColor(...mutedRgb)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.8)
  doc.text(
    `Bank: ${officeSettings.bankName} (${officeSettings.bankBranch})`,
    margin + 4,
    summaryTopY + 30.5,
  )
  doc.text(
    `A/C Name: ${officeSettings.accountHolderName}`,
    margin + 4,
    summaryTopY + 35,
  )
  doc.text(
    `A/C No: ${officeSettings.accountNumber}  |  IFSC: ${officeSettings.ifscCode}`,
    margin + 4,
    summaryTopY + 39.5,
  )
  if (officeSettings.upiId) {
    doc.text(`UPI ID: ${officeSettings.upiId}`, margin + 4, summaryTopY + 44)
  }
  doc.text(
    'Subject to local jurisdiction. Goods & services billed under GST.',
    margin + 4,
    summaryTopY + 51,
  )

  // Right: Tax & Final Payment Summary Box
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(...borderRgb)
  doc.roundedRect(rightBoxX, summaryTopY, rightBoxWidth, 56, 2, 2, 'FD')

  const summaryRows: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: 'Invoice Amount (Subtotal)', value: formatInrPdf(invoice.subtotal) },
    { label: 'Discount', value: `- ${formatInrPdf(invoice.discountAmount)}` },
    { label: 'Taxable Value', value: formatInrPdf(tax.taxableAmount) },
    { label: 'CGST', value: formatInrPdf(tax.cgstAmount) },
    { label: 'SGST', value: formatInrPdf(tax.sgstAmount) },
    { label: 'IGST', value: formatInrPdf(tax.igstAmount) },
  ]

  let rowY = summaryTopY + 6
  summaryRows.forEach((row) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...mutedRgb)
    doc.text(row.label, rightBoxX + 4, rowY)

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...darkRgb)
    doc.text(row.value, rightBoxX + rightBoxWidth - 4, rowY, { align: 'right' })
    rowY += 5.2
  })

  // Highlighted Final Payment Price Bar
  doc.setFillColor(...primaryRgb)
  doc.rect(rightBoxX, summaryTopY + 37, rightBoxWidth, 9, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text('Final Payment Price', rightBoxX + 4, summaryTopY + 42.8)
  doc.text(
    formatInrPdf(invoice.totalAmount),
    rightBoxX + rightBoxWidth - 4,
    summaryTopY + 42.8,
    { align: 'right' },
  )

  // Paid & Balance Due
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...mutedRgb)
  doc.text('Paid Amount', rightBoxX + 4, summaryTopY + 50.5)
  doc.setTextColor(21, 128, 61)
  doc.setFont('helvetica', 'bold')
  doc.text(
    formatInrPdf(invoice.paidAmount),
    rightBoxX + rightBoxWidth - 4,
    summaryTopY + 50.5,
    { align: 'right' },
  )

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...mutedRgb)
  doc.text('Balance Due', rightBoxX + 4, summaryTopY + 54.5)
  doc.setTextColor(balanceDue > 0 ? 185 : 21, balanceDue > 0 ? 28 : 128, balanceDue > 0 ? 28 : 61)
  doc.setFont('helvetica', 'bold')
  doc.text(
    formatInrPdf(balanceDue),
    rightBoxX + rightBoxWidth - 4,
    summaryTopY + 54.5,
    { align: 'right' },
  )

  // 5. Single-Page Signatory & Footer
  const footerY = pageHeight - 16
  doc.setDrawColor(...borderRgb)
  doc.line(margin, footerY - 8, pageWidth - margin, footerY - 8)

  doc.setTextColor(...mutedRgb)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text(
    `Computer-generated Tax Invoice • ${officeSettings.organizationName}`,
    margin,
    footerY,
  )

  doc.setTextColor(...darkRgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text(
    `For ${officeSettings.organizationName}`,
    pageWidth - margin,
    footerY - 3,
    { align: 'right' },
  )
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...mutedRgb)
  doc.text('Authorized Signatory', pageWidth - margin, footerY + 1.5, {
    align: 'right',
  })

  doc.save(`${invoice.invoiceNumber}.pdf`)
}
