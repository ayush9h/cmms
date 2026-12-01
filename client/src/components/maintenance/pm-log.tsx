"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CalendarCheck, Check, Pencil, Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmt, plural } from "@/lib/format";
import { postJson, query } from "@/lib/api";
import { useDebounced, useJson, useListState } from "@/lib/hooks";
import {
  Card,
  ErrorState,
  Field,
  FilterBar,
  PageHead,
  Pager,
} from "@/components/ui";

const today = () => new Date().toLocaleDateString("en-CA");
const STATUS = [
  ["1", "Open"],
  ["0", "Done"],
];
const TABLE =
  "w-full min-w-[760px] border-collapse text-[13.5px] tabular-nums [&_th]:bg-shell [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:text-[12.5px] [&_th]:font-medium [&_th]:text-muted [&_td]:px-3 [&_td]:py-3 [&_td]:border-b [&_td]:border-line [&_tr:last-child>td]:border-b-0";

export function PmLog() {
  const [{ nonce, q, filters, page, size }, dispatch] = useListState({
    open: "1",
  });
  const open = filters.open === "1";
  const search = useDebounced(q.trim());
  const { data, error, busy } = useJson(
    `/api/pm?${query({ q: search, open, page, page_size: size })}`,
    nonce,
  );
  const [closing, setClosing] = useState<any>(null);
  const retry = () => dispatch({ type: "retry" });

  return (
    <>
      <PageHead
        title="PM schedule"
        icon={CalendarCheck}
        sub={data ? `${plural(data.all, "task")} planned` : "Loading…"}
      >
        <Link href="/maintenance/new" className={buttonVariants()}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          Add PM task
        </Link>
      </PageHead>
      <main className="px-[clamp(16px,2.5vw,28px)] pt-2 pb-10">
        {error && !data ? (
          <ErrorState title="Can’t load the PM schedule">
            <p>{error.message}</p>
            <button type="button" className={buttonVariants()} onClick={retry}>
              <RotateCw size={16} strokeWidth={1.8} aria-hidden="true" />
              Retry
            </button>
          </ErrorState>
        ) : (
          <Card id="pm-h" title={open ? "Open tasks" : "Completed tasks"}>
            <FilterBar
              label="Filter PM tasks"
              q={q}
              onQ={(value) => dispatch({ type: "q", value })}
              placeholder="Search asset, task, person"
              count={data && plural(data.total, "task")}
            >
              <div
                role="radiogroup"
                aria-label="Status"
                className="grid grid-cols-2 gap-1 p-1 rounded-sm border border-line-strong bg-panel-2"
              >
                {STATUS.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={filters.open === v}
                    onClick={() =>
                      dispatch({ type: "filter", patch: { open: v } })
                    }
                    className={`h-8 px-3 rounded-sm text-sm font-semibold ${
                      filters.open === v
                        ? "bg-panel text-ink shadow-card"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </FilterBar>
            {!data ? (
              <div className="h-[220px] rounded-sm bg-[linear-gradient(90deg,var(--ground),var(--panel-2),var(--ground))] bg-[length:200%_100%] animate-shimmer" />
            ) : data.items.length ? (
              <>
                <div
                  className={`overflow-x-auto transition-opacity ${busy ? "opacity-55" : ""}`}
                  aria-busy={busy}
                >
                  <table className={TABLE}>
                    <thead>
                      <tr>
                        <th scope="col">Due</th>
                        <th scope="col">Asset</th>
                        <th scope="col">Task</th>
                        <th scope="col">Repeats</th>
                        <th scope="col" className="text-right">
                          {open ? "Est. h" : "Actual h"}
                        </th>
                        {!open && <th scope="col">Done</th>}
                        <th scope="col">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((r) => {
                        const late = open ? r.due < today() : r.done > r.due;
                        return (
                          <tr key={r.entry_id} className="hover:bg-hover">
                            <td
                              className={
                                late && open
                                  ? "font-semibold text-crit"
                                  : "font-medium"
                              }
                            >
                              {fmt.day(r.due)}
                              {open && late && (
                                <span className="block text-xs">Overdue</span>
                              )}
                            </td>
                            <td>
                              <span className="block font-medium">
                                {r.name}
                              </span>
                              <span className="block text-xs text-muted">
                                <span className="font-mono text-[0.86em]">
                                  {r.id}
                                </span>{" "}
                                · {r.area}
                              </span>
                            </td>
                            <td>{r.title}</td>
                            <td className="text-muted">
                              {r.every_days
                                ? `Every ${plural(r.every_days, "day")}`
                                : "One-off"}
                            </td>
                            <td className="text-right">
                              {fmt.n(open ? r.est_hours : r.actual_hours)}
                            </td>
                            {!open && (
                              <td className={late ? "text-crit" : ""}>
                                {fmt.day(r.done)}
                                {late && (
                                  <span className="block text-xs">Late</span>
                                )}
                              </td>
                            )}
                            <td className="text-right whitespace-nowrap">
                              {open && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Link
                                    href={`/maintenance/new?edit=${r.entry_id}`}
                                    className="inline-grid place-items-center size-7 rounded-sm text-muted hover:bg-brand-soft hover:text-accent"
                                    aria-label={`Edit ${r.title} on ${r.name}`}
                                    title="Edit"
                                  >
                                    <Pencil
                                      size={14}
                                      strokeWidth={1.8}
                                      aria-hidden="true"
                                    />
                                  </Link>
                                  <button
                                    type="button"
                                    className={buttonVariants({
                                      variant: "secondary",
                                      size: "sm",
                                    })}
                                    onClick={() => setClosing(r)}
                                  >
                                    <Check
                                      size={14}
                                      strokeWidth={2}
                                      aria-hidden="true"
                                    />
                                    Mark done
                                  </button>
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pager
                  page={data.page}
                  pages={data.pages}
                  total={data.total}
                  size={data.page_size}
                  noun="tasks"
                  onPage={(value) => dispatch({ type: "page", value })}
                  onSize={(value) => dispatch({ type: "size", value })}
                />
              </>
            ) : (
              <p className="py-6 text-muted">
                {open ? "No open PM tasks." : "No completed PM tasks yet."}
              </p>
            )}
          </Card>
        )}
      </main>
      <DoneDialog
        task={closing}
        onClose={() => setClosing(null)}
        onDone={() => {
          setClosing(null);
          retry();
        }}
      />
    </>
  );
}

const BLANK_DONE = () => ({ done: today(), actual_hours: "", cost: "" });

function DoneDialog({ task, onClose, onDone }: any) {
  const [form, setForm] = useState(BLANK_DONE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<any>(null);
  const bind = (key) => ({
    value: form[key],
    onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await postJson(`/api/pm/${task.entry_id}/done`, {
        done: form.done,
        actual_hours: Number(form.actual_hours) || 0,
        cost: Number(form.cost) || 0,
      });
      setForm(BLANK_DONE());
      onDone();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(task)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Mark task done</DialogTitle>
            <DialogDescription>
              {task?.title} · {task?.name}
              {task?.every_days
                ? `. The next one is scheduled ${plural(task.every_days, "day")} after this due date.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Field label="Completed on">
            <input {...bind("done")} type="date" required max={today()} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Actual hours">
              <input
                {...bind("actual_hours")}
                type="number"
                inputMode="decimal"
                min={0}
                max={1000}
                step="0.1"
                required
                placeholder={task ? String(task.est_hours) : ""}
              />
            </Field>
            <Field label="Cost">
              <input
                {...bind("cost")}
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                placeholder="0"
              />
            </Field>
          </div>
          {error && (
            <p className="text-[13px] font-medium text-crit" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" loading={saving} loadingText="Saving…">
              Mark done
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
