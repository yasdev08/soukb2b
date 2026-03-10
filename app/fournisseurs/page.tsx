import HomePage from "../page";

type SearchParams = {
  category?: string;
  wilaya?: string;
  q?: string;
  page?: string;
};

export default function FournisseursPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return <HomePage searchParams={searchParams} />;
}
