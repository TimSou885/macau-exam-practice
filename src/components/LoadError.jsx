import { Link } from 'react-router-dom'

export default function LoadError({ message, onRetry, backTo }) {
  return (
    <div className="card mx-auto max-w-md py-10 text-center" role="alert">
      <p className="font-semibold">無法載入題目</p>
      <p className="muted mt-1 text-sm">{message}</p>
      <div className="mt-5 flex justify-center gap-2">
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn-primary">
            重試
          </button>
        )}
        {backTo && (
          <Link to={backTo} className="btn-secondary">
            返回
          </Link>
        )}
      </div>
    </div>
  )
}
