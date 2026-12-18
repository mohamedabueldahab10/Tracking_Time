import { SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from '../components/button-class'
import { Message } from '../components/state'

export const NotFoundPage = () => (
  <Message icon={SearchX} title="Page not found" text="The address may be wrong.">
    <Link to="/" className={buttonClass()}>
      Go to the dashboard
    </Link>
  </Message>
)
