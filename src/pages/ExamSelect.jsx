import ExamCards from '../components/ExamCards'
import { PageHeader } from '../components/ui'

export default function ExamSelect() {
  return (
    <div className="space-y-6">
      <PageHeader title="選擇考試">按你目標職程要求的學歷選擇。</PageHeader>
      <ExamCards />
      <p className="muted text-sm">
        不確定該考哪一個？看看{' '}
        <a href="/430-vs-260" className="link">
          430 與 260 的分別
        </a>
        。
      </p>
    </div>
  )
}
