import { Component } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import ExamSelect from './pages/ExamSelect'
import Practice from './pages/Practice'
import Session from './pages/Session'
import Result from './pages/Result'
import WrongQuestions from './pages/WrongQuestions'
import Challenge from './pages/Challenge'
import SpacedReview from './pages/SpacedReview'
import Progress from './pages/Progress'
import NotFound from './pages/NotFound'

class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center" role="alert">
        <h1 className="h1">頁面出了點問題</h1>
        <p className="muted mt-2">你的學習紀錄仍然保留。請重新載入頁面。</p>
        <a href="/" className="btn-primary mt-6">
          返回首頁
        </a>
      </div>
    )
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/exam" element={<ExamSelect />} />
          <Route path="/practice/:examType" element={<Practice />} />
          <Route path="/quiz/:examType" element={<Session mode="practice" />} />
          <Route path="/result" element={<Result />} />
          <Route path="/wrong" element={<WrongQuestions />} />
          <Route path="/wrong/quiz" element={<Session mode="wrong" />} />
          <Route path="/review" element={<SpacedReview />} />
          <Route path="/review/session" element={<Session mode="review" />} />
          <Route path="/challenge" element={<Challenge />} />
          <Route path="/challenge/result" element={<Result challenge />} />
          <Route path="/challenge/:examType" element={<Session mode="challenge" />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  )
}
