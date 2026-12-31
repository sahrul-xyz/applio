export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance']

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offered', 'Rejected']

export const INTERVIEW_TYPES = ['Online', 'On-site']

export const SORT_FIELDS = [
  { value: 'created_at', label: 'Newest' },
  { value: 'application_date', label: 'Application date' },
  { value: 'company_name', label: 'Company' },
  { value: 'job_position', label: 'Position' },
]

export const STATUS_TONE = {
  Wishlist: 'statusWishlist',
  Applied: 'statusApplied',
  Interview: 'statusInterview',
  Offered: 'statusOffered',
  Rejected: 'statusRejected',
}
