import {connection} from 'next/server'

import {mailConfigured} from '@/lib/mail'

import ForgotForm from './forgot-form'

export const metadata = {title: 'Forgot your password · StudyBuddy'}

export default async function ForgotPasswordPage() {
  await connection()

  return <ForgotForm mailReady={mailConfigured()} />
}
