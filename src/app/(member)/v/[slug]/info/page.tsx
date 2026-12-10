import { redirect } from "next/navigation";

/** Legacy route — content now lives on the venue page. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  redirect(`/v/${(await params).slug}#pricing`);
}
