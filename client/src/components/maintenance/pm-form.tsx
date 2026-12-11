"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { CalendarCheck, List, Save, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/auth/provider";
import { postJson, putJson } from "@/lib/api";
import { today } from "@/lib/format";
import { useJson } from "@/lib/hooks";
import {
  Field,
  FormFoot,
  FormSection,
  PageHead,
  Select,
} from "@/components/ui";

const ALERT =
  "mb-4 px-3.5 py-2.5 rounded-sm border border-danger-line bg-danger-bg text-danger-ink";

export function PmForm({ edit }: any) {
  const router = useRouter();
  const { user } = useAuth();
  const options = useJson("/api/options");
  const entry = useJson(edit ? `/api/pm/${edit}` : null);
  const [form, setForm] = useState({
    asset_id: "",
    title: "",
    due: today(),
    every_days: "",
    est_hours: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<any>(null);
  const set = (key) => (v) => setForm((f) => ({ ...f, [key]: v }));
  const bind = (key) => ({
    name: key,
    value: form[key],
    onChange: (e) => set(key)(e.target.value),
  });

  useEffect(() => {
    const d = entry.data;
    if (!d || entry.busy) return; // fresh only
    setForm({
      asset_id: d.id,
      title: d.title,
      due: d.due,
      every_days: d.every_days ? String(d.every_days) : "",
      est_hours: String(d.est_hours),
    });
  }, [entry.data, entry.busy]);

  const asset = options.data?.asset.find((a) => a.id === form.asset_id);

  async function submit(e) {
    e.preventDefault();
    if (!form.asset_id) return setError("Choose the asset this task is for.");
    if (!(Number(form.est_hours) > 0))
      return setError("Enter the estimated hours (more than 0).");
    setSaving(true);
    setError(null);
    try {
      const body = {
        asset_id: form.asset_id,
        title: form.title.trim(),
        due: form.due,
        every_days: form.every_days
          ? Math.floor(Number(form.every_days))
          : null,
        est_hours: Number(form.est_hours),
      };
      await (edit
        ? putJson(`/api/pm/${edit}`, body)
        : postJson("/api/pm", body));
      router.push("/maintenance");
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <PageHead
        title={edit ? "Edit PM task" : "Add PM task"}
        sub="Planned maintenance: what to do, on which machine, and when it is due."
        icon={CalendarCheck}
      >
        <Link
          href="/maintenance"
          className={buttonVariants({ variant: "secondary" })}
        >
          <List size={16} strokeWidth={1.8} aria-hidden="true" />
          PM schedule
        </Link>
      </PageHead>
      <main className="px-[clamp(16px,2.5vw,28px)] pt-2 pb-10">
        {entry.error ? (
          <p className={ALERT} role="alert">
            Can’t open this task: {entry.error.message}
          </p>
        ) : options.error ? (
          <p className={ALERT} role="alert">
            Can’t reach the OPMAX server: {options.error.message}.
          </p>
        ) : !options.data || (edit && (entry.busy || !entry.data)) ? (
          <div
            className="h-[220px] rounded-sm bg-[linear-gradient(90deg,var(--ground),var(--panel-2),var(--ground))] bg-[length:200%_100%] animate-shimmer"
            role="status"
            aria-label="Loading form"
          />
        ) : (
          <form
            className="rounded-sm border border-line bg-panel shadow-card"
            onSubmit={submit}
          >
            <FormSection
              id="sec-task"
              title="Task"
              sub="The machine and the job to be done."
              cols={2}
            >
              <Field as="div" label="Asset" hint={asset?.area}>
                <Select
                  label="Asset"
                  hideLabel
                  required
                  field
                  value={form.asset_id}
                  placeholder="Choose an asset"
                  options={options.data.asset.map((a) => ({
                    value: a.id,
                    label: `${a.id} · ${a.name}`,
                  }))}
                  onChange={set("asset_id")}
                />
              </Field>
              <Field label="Task">
                <input
                  {...bind("title")}
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="e.g. Lubricate spindle bearings"
                />
              </Field>
            </FormSection>
            <FormSection
              id="sec-plan"
              title="Schedule"
              sub="When it is due, how often it repeats and how long it should take."
              cols={3}
            >
              <Field label="Due date">
                <input {...bind("due")} type="date" required />
              </Field>
              <Field
                label="Repeat every (days)"
                hint="Leave empty for a one-off task."
              >
                <input
                  {...bind("every_days")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={3650}
                  step={1}
                  placeholder="One-off"
                />
              </Field>
              <Field label="Estimated hours">
                <input
                  {...bind("est_hours")}
                  type="number"
                  inputMode="decimal"
                  min={0.1}
                  max={1000}
                  step="0.1"
                  required
                />
              </Field>
            </FormSection>
            <FormFoot
              error={error}
              note={
                edit
                  ? `Added by ${entry.data.entered_by}`
                  : `Added as ${user.id} · ${user.name}`
              }
            >
              <Link
                href="/maintenance"
                className={buttonVariants({ variant: "secondary" })}
              >
                <X size={16} strokeWidth={1.8} aria-hidden="true" />
                Cancel
              </Link>
              <Button
                type="submit"
                loading={saving}
                loadingText="Saving…"
                leadingIcon={
                  <Save size={16} strokeWidth={1.8} aria-hidden="true" />
                }
              >
                {edit ? "Save changes" : "Add task"}
              </Button>
            </FormFoot>
          </form>
        )}
      </main>
    </>
  );
}
