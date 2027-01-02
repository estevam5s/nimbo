import type { Metadata } from "next";
import { PageHeader } from "@/components/painel/ui";
import { StorageTables } from "@/components/painel/tables";

export const metadata: Metadata = { title: "Armazenamento" };

export default async function Armazenamento({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta = "" } = await searchParams;
  return (
    <>
      <PageHeader title="Armazenamento" desc="Buckets R2, bancos D1 e namespaces KV de todas as contas." />
      <StorageTables account={conta} />
    </>
  );
}
