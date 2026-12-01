import { PmForm } from "@/components/maintenance/pm-form";

export const metadata = { title: "PM task" };

export default async function Page({ searchParams }: any) {
  const { edit } = await searchParams;
  return (
    <PmForm
      edit={typeof edit === "string" && /^\d+$/.test(edit) ? edit : undefined}
    />
  );
}
