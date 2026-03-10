import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">A propos de Souk B2B</h1>
        <p className="text-gray-600 leading-7">
          Souk B2B est une plateforme qui connecte les e-commercants algeriens avec des
          fournisseurs grossistes verifies. Notre objectif est simple: reduire le temps
          de recherche, renforcer la confiance, et faciliter la prise de contact.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <div className="rounded-xl border p-4 bg-gray-50">
            <h2 className="font-semibold text-gray-900 mb-2">1. Decouvrir</h2>
            <p className="text-sm text-gray-600">
              Recherchez des fournisseurs par categorie, wilaya et type de produits.
            </p>
          </div>
          <div className="rounded-xl border p-4 bg-gray-50">
            <h2 className="font-semibold text-gray-900 mb-2">2. Comparer</h2>
            <p className="text-sm text-gray-600">
              Consultez les profils, prix de gros, MOQ, avis et informations de contact.
            </p>
          </div>
          <div className="rounded-xl border p-4 bg-gray-50">
            <h2 className="font-semibold text-gray-900 mb-2">3. Contacter</h2>
            <p className="text-sm text-gray-600">
              Envoyez une demande directement depuis la plateforme ou via WhatsApp.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/fournisseurs"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            Voir les fournisseurs
          </Link>
          <Link
            href="/categories"
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition"
          >
            Parcourir les categories
          </Link>
        </div>
      </div>
    </div>
  );
}
