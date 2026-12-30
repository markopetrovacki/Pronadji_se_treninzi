import { Route, Routes } from 'react-router'
import { useAuth } from '../../auth.jsx'
import ComingSoon from '../ComingSoon.jsx'
import AdminPanel, { NoAccess } from './AdminPanel.jsx'
import Certificates from './Certificates.jsx'
import FeedbackList from './FeedbackList.jsx'
import Overview from './Overview.jsx'
import Parks from './Parks.jsx'
import PostEditor from './PostEditor.jsx'
import Posts from './Posts.jsx'
import Questions from './Questions.jsx'
import Reviews from './Reviews.jsx'
import Users from './Users.jsx'
import Writers from './Writers.jsx'

/** Sve stranice ispod /admin. Autor koji nije administrator vidi samo objave. Prava proverava i backend. */
export default function Admin() {
  const { user } = useAuth()
  if (!user.is_admin && !user.can_write_posts) return <NoAccess />
  return (
    <Routes>
      <Route element={<AdminPanel />}>
        <Route path="objave" element={<Posts />} />
        <Route path="objave/:id" element={<PostEditor />} />
        {user.is_admin ? (
          <>
            <Route index element={<Overview />} />
            <Route path="korisnici" element={<Users />} />
            <Route path="autori" element={<Writers />} />
            <Route path="utisci" element={<Reviews />} />
            <Route path="diplome" element={<Certificates />} />
            <Route path="parkovi" element={<Parks />} />
            <Route path="pitanja/:id?" element={<Questions />} />
            <Route path="predlozi" element={<FeedbackList />} />
          </>
        ) : <Route path="*" element={<NoAccess writer />} />}
      </Route>
      <Route path="*" element={<ComingSoon />} />
    </Routes>
  )
}
