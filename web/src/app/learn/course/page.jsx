import Link from 'next/link';
import CoursePreview from '@/modules/academy/studio/CoursePreview.jsx';
export default async function Page({searchParams}){const {id}=await searchParams;return <main className="space-y-4"><Link href="/learn" className="underline">Back to Academy</Link><CoursePreview id={typeof id==='string'?id:''}/></main>}
