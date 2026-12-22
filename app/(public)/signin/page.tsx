import {Suspense} from 'react'

import SignInForm from './signin-form'

export const metadata = {title: 'Sign in · StudyBuddy'}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  )
}
