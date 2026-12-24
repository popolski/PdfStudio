import { Link } from 'react-router-dom'
import { ToolLayout } from '../components/ToolLayout'

export function NotFound() {
  return (
    <ToolLayout title="Page introuvable" description="Cette adresse ne correspond à aucun outil. Choisissez-en un dans la barre ci-dessus ou revenez à l'accueil.">
      <Link to="/" className="inline-flex rounded-lg bg-gold px-5 py-3 font-semibold text-brand-700 hover:bg-gold-hover">
        Voir tous les outils
      </Link>
    </ToolLayout>
  )
}
