import Link from 'next/link';
import {ProfileForm} from '@/modules/account/ProfileForm.jsx';
export default function RegisterPage(){return <div className="mx-auto max-w-3xl space-y-5"><header><p className="ds-eyebrow">CodeKaisen account</p><h1 className="text-2xl font-semibold">Create your account</h1><p className="ds-muted">Set up your developer identity and education details.</p></header><ProfileForm register/><p>Already registered? <Link href="/login" className="underline">Sign in</Link></p></div>}
