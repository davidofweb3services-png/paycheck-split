export type Bucket = {
  id: string
  name: string
  percentBp: number
  color: string
  isBuffer: boolean
}

export type Allocation = {
  bucketId: string
  amountCents: number
  percentBp: number
}

export type Income = {
  id: string
  amountCents: number
  date: string
  source: string
  note: string
  allocations: Allocation[]
}

export type Transaction = {
  id: string
  amountCents: number
  date: string
  bucketId: string
  category: string
  payee: string
  note: string
  importBatchId?: string
}

export type Transfer = {
  id: string
  fromBucketId: string
  toBucketId: string
  amountCents: number
  date: string
  note: string
}

export type CsvMapping = {
  date: string
  description: string
  amount: string
  spendingIsNegative: boolean
}

export type AppState = {
  version: 1
  onboarded: boolean
  currency: string
  buckets: Bucket[]
  incomes: Income[]
  transactions: Transaction[]
  transfers: Transfer[]
  categories: string[]
  csvMappings: Record<string, CsvMapping>
}
