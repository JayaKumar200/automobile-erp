export type BankAccountType = 'Current' | 'Savings' | 'Overdraft'

export interface OfficeSettings {
  organizationName: string
  tagline: string
  logoUrl: string | null
  profileImageUrl: string | null
  officeName: string
  gstin: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
  bankName: string
  accountHolderName: string
  accountNumber: string
  ifscCode: string
  bankBranch: string
  accountType: BankAccountType
  upiId: string
}
