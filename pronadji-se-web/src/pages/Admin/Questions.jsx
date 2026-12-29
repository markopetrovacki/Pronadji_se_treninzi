import { Link, useParams } from 'react-router'
import { answerQuestion, getQuestionMessages, getQuestions, markQuestionRead } from '../../adminApi.js'
import Avatar from '../../components/Avatar.jsx'
import Badge from '../../components/Badge.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { ago } from '../../dates.js'
import { useInterval } from '../../useInterval.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import messages from '../Messages/Messages.module.css'
import Loading from '../Profile/Loading.jsx'
import SupportChat from '../Support/SupportChat.jsx'
import { Page, useAdmin } from './AdminPanel.jsx'
import { Nothing } from './Moderation.jsx'

const REFRESH_LIST = 20_000

/** Pitanja koja korisnici šalju timu sajta. Na telefonu se vidi ili lista ili razgovor. */
export default function Questions() {
  const { id } = useParams()
  const phone = usePhone()
  const { reloadSummary } = useAdmin()
  const { data: questions, error, reload } = useLoad(getQuestions, 'pitanja')
  useInterval(reload, REFRESH_LIST)
  if (!questions) return <Loading error={error} onRetry={reload} />

  // Na računaru prvo pitanje nije samo otvoreno, da se ne bi slučajno označilo kao pročitano
  const open = questions.find((item) => item.id === Number(id))
  const chat = open && (
    <SupportChat
      key={open.id}
      id={open.id}
      asTeam
      title={open.user_name}
      text={open.user_email}
      phone={phone}
      back={phone ? '/admin/pitanja' : undefined}
      load={(beforeId) => getQuestionMessages(open.id, beforeId)}
      onSend={(body) => answerQuestion(open.id, body)}
      markRead={() => markQuestionRead(open.id)}
      onChanged={() => Promise.all([reload(), reloadSummary()])}
    />
  )
  if (phone && open) return chat

  return (
    <Page title="Pitanja korisnika" text="Odgovor stiže korisniku kao poruka tima, bez tvog imena.">
      <FormError>{error || (id && !open && 'Ovo pitanje ne postoji. Izaberi drugo iz liste.')}</FormError>
      {!questions.length ? <Nothing>Još niko nije postavio pitanje.</Nothing> : (
        <div className={messages.columns}>
          <div className={messages.list}>
            <ul>
              {questions.map((item) => (
                <li key={item.id}>
                  <Link to={`/admin/pitanja/${item.id}`} state={{ keepScroll: true }} aria-current={item === open ? 'true' : undefined} className={item.unread_count ? messages.unread : undefined}>
                    <Avatar name={item.user_name} className={messages.avatar} />
                    <div>
                      <p><strong>{item.user_name}</strong><time>{ago(item.last_message_at)}</time></p>
                      <p><span>{item.last_message}</span><Badge count={item.unread_count} /></p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {chat ?? (!phone && <Nothing>Izaberi pitanje iz liste.</Nothing>)}
        </div>
      )}
    </Page>
  )
}
