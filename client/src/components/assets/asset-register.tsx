"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Pencil, Plus, RotateCw, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useAuth } from "@/auth/provider";
import { UpgradeDialog } from "@/components/premium/upgrade-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fmt, plural } from "@/lib/format";
import { getJson, query } from "@/lib/api";
import { useDebounced, useJson, useListState } from "@/lib/hooks";
import {
  Card,
  ErrorState,
  FilterBar,
  FilterMenu,
  PageHead,
  Pager,
} from "@/components/ui";

const list = (values = []) => values.map((v) => ({ value: v, label: v }));

const BLANK = { area: [] as string[], cls: [] as string[] };

export function AssetRegister({ created, updated }: any) {
  const { isManager } = useAuth();
  const panel = useRef<any>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [doomed, setDoomed] = useState<any>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const [{ nonce, q, filters, page, size }, dispatch] = useListState(BLANK);
  const { area, cls } = filters;
  const search = useDebounced(q.trim());
  const options = useJson("/api/options");
  const { data, error, busy } = useJson(
    `/api/assets?${query({ q: search, area, cls, page, page_size: size })}`,
    nonce,
  );
  const filtered = Boolean(search || area.length || cls.length);
  const flagged = updated || created;
  // free accounts register up to `limit` assets; Premium sends limit: null
  const limit = data?.limit ?? null;
  const left = limit == null ? null : Math.max(0, limit - data.all);
  const full = left === 0;
  const fields = [
    {
      key: "area",
      label: "Shop",
      multi: true,
      placeholder: "Select shops",
      options: options.data && list(options.data.area),
    },
    {
      key: "cls",
      label: "Class",
      multi: true,
      placeholder: "Select classes",
      options: options.data && list(options.data.cls),
    },
  ];

  async function remove() {
    setDoomed((d) => ({ ...d, busy: true, error: null }));
    try {
      await getJson(`/api/assets/${encodeURIComponent(doomed.asset.id)}`, {
        method: "DELETE",
      });
      setRemoved(doomed.asset.id);
      setDoomed(null);
      dispatch({ type: "retry" });
    } catch (err: any) {
      setDoomed((d) => ({ ...d, busy: false, error: err.message }));
    }
  }

  const goTo = (n: any) => {
    dispatch({ type: "page", value: n });
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <PageHead
        title="Asset register"
        sub={
          data && options.data
            ? `${plural(data.all, "asset")} across ${plural(options.data.area.length, "shop")}${
                limit == null
                  ? ""
                  : limit === 0
                    ? " · free month ended"
                    : ` · ${left} of ${limit} free slots left`
              }`
            : "Loading…"
        }
      >
        {isManager &&
          (full ? (
            <button
              type="button"
              onClick={() => setUpgrade(true)}
              className={buttonVariants({ variant: "secondary" })}
            >
              <Sparkles size={16} strokeWidth={1.8} aria-hidden="true" />
              Asset limit reached
            </button>
          ) : (
            <Link href="/assets/new" className={buttonVariants()}>
              <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
              New asset
            </Link>
          ))}
      </PageHead>
      <main
        className={"px-[clamp(16px,2.5vw,28px)] pt-2 pb-10 transition-opacity"}
      >
        {full && isManager && (
          <p
            className={
              "mb-4 px-3.5 py-2.5 rounded-sm border border-line bg-panel-2 text-ink-2"
            }
            role="status"
          >
            {limit === 0
              ? "Your free month has ended."
              : `The free plan covers ${limit} assets.`}{" "}
            Editing stays open —{" "}
            <button
              type="button"
              onClick={() => setUpgrade(true)}
              className={buttonVariants({ variant: "link", size: "inline" })}
            >
              upgrade
            </button>{" "}
            to add more.
          </p>
        )}
        {removed && (
          <p
            className={
              "mb-4 px-3.5 py-2.5 rounded-sm border border-ok-line bg-ok-bg text-ok-ink"
            }
            role="status"
          >
            <b>{removed}</b> was deleted. Its breakdown and production history
            stays in the logs and dashboards.
          </p>
        )}
        {flagged && !removed && (
          <p
            className={
              "mb-4 px-3.5 py-2.5 rounded-sm border border-ok-line bg-ok-bg text-ok-ink"
            }
            role="status"
          >
            <b>{flagged}</b>{" "}
            {updated
              ? "was updated in the asset register."
              : "was added to the asset register."}
          </p>
        )}
        {error && !data ? (
          <ErrorState title="Can’t load the asset register">
            <p>{error.message}</p>
            <button
              type="button"
              className={buttonVariants()}
              onClick={() => dispatch({ type: "retry" })}
            >
              <RotateCw size={16} strokeWidth={1.8} aria-hidden="true" />
              Retry
            </button>
          </ErrorState>
        ) : (
          <Card
            id="reg-h"
            title="All assets"
            className="scroll-mt-[88px]"
            ref={panel}
          >
            <FilterBar
              label="Filter assets"
              q={q}
              onQ={(value: any) => dispatch({ type: "q", value })}
              placeholder="Search ID, name, OEM, application"
              count={
                data &&
                (filtered
                  ? `${data.total} of ${data.all} match`
                  : plural(data.all, "asset"))
              }
            >
              <FilterMenu
                fields={fields}
                value={filters}
                onChange={(key: any, value: any) =>
                  dispatch({ type: "filter", patch: { [key]: value } })
                }
                onClear={() => dispatch({ type: "clear" })}
              />
            </FilterBar>
            {!data ? (
              <div
                className={
                  "h-[220px] rounded-sm bg-[linear-gradient(90deg,var(--ground),var(--panel-2),var(--ground))] bg-[length:200%_100%] animate-shimmer"
                }
              />
            ) : data.items.length ? (
              <>
                <div
                  className={`overflow-x-auto transition-opacity ${busy ? "opacity-55" : ""}`}
                  aria-busy={busy}
                >
                  <table
                    className={
                      "w-full border-collapse text-[13.5px] tabular-nums [&_th]:sticky [&_th]:top-0 [&_th]:z-[1] [&_th]:bg-shell [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-left [&_th]:text-[12.5px] [&_th]:font-medium [&_th]:text-muted [&_th]:whitespace-nowrap [&_th:first-child]:rounded-l-sm [&_th:last-child]:rounded-r-sm [&_td]:px-3 [&_td]:py-3 [&_td]:border-b [&_td]:border-line [&_td]:align-top [&_tr:last-child>td]:border-b-0"
                    }
                  >
                    <thead>
                      <tr>
                        <th scope="col">Asset ID</th>
                        <th scope="col">Asset name</th>
                        <th scope="col">Shop</th>
                        <th scope="col">Class</th>
                        <th scope="col">OEM</th>
                        <th scope="col">Installed</th>
                        <th
                          scope="col"
                          className={"text-right whitespace-nowrap"}
                        >
                          Breakdowns
                        </th>
                        <th
                          scope="col"
                          className={"text-right whitespace-nowrap"}
                        >
                          Downtime
                        </th>
                        <th scope="col">Last breakdown</th>
                        {isManager && (
                          <th scope="col">
                            <span className="sr-only">Actions</span>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((a: any) => (
                        <tr
                          key={a.id}
                          className={
                            a.id === flagged
                              ? "bg-brand-soft"
                              : "hover:bg-hover"
                          }
                        >
                          <td
                            className={
                              "font-mono text-[0.86em] whitespace-nowrap"
                            }
                          >
                            {a.id}
                          </td>
                          <td>
                            <span className={"block font-medium"}>
                              {a.name}
                            </span>
                            <span className={"block text-xs text-muted"}>
                              {a.application}
                            </span>
                          </td>
                          <td className="whitespace-nowrap">{a.area}</td>
                          <td>{a.cls}</td>
                          <td>{a.oem}</td>
                          <td className="whitespace-nowrap">
                            {fmt.day(a.installed)}
                            <span className={"block text-xs text-muted"}>
                              {fmt.n(a.age)} yr
                            </span>
                          </td>
                          <td className={"text-right whitespace-nowrap"}>
                            {a.events}
                          </td>
                          <td className={"text-right whitespace-nowrap"}>
                            {fmt.n(a.downtime_h)} h
                          </td>
                          <td className="whitespace-nowrap">
                            {fmt.day(a.last_bd)}
                          </td>
                          {isManager && (
                            <td className="whitespace-nowrap text-right">
                              <Link
                                href={`/assets/${encodeURIComponent(a.id)}/edit`}
                                className="inline-grid place-items-center size-7 -mt-[3px] rounded-sm text-muted hover:bg-brand-soft hover:text-accent"
                                aria-label={`Edit ${a.id}`}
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
                                onClick={() =>
                                  setDoomed({
                                    asset: a,
                                    busy: false,
                                    error: null,
                                  })
                                }
                                className="inline-grid place-items-center size-7 -mt-[3px] rounded-sm text-muted hover:bg-danger-bg hover:text-crit"
                                aria-label={`Delete ${a.id}`}
                                title="Delete"
                              >
                                <Trash2
                                  size={14}
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pager
                  page={data.page}
                  pages={data.pages}
                  total={data.total}
                  size={data.page_size}
                  noun="assets"
                  onPage={goTo}
                  onSize={(value: any) => dispatch({ type: "size", value })}
                />
              </>
            ) : (
              <div
                className={"grid justify-items-start gap-1.5 py-6 text-muted"}
              >
                <p>No assets match these filters.</p>
                <button
                  type="button"
                  className={buttonVariants({
                    variant: "link",
                    size: "inline",
                  })}
                  onClick={() => dispatch({ type: "reset" })}
                >
                  Clear filters
                </button>
              </div>
            )}
          </Card>
        )}
      </main>
      <UpgradeDialog open={upgrade} onOpenChange={setUpgrade} />
      <Dialog
        open={Boolean(doomed)}
        onOpenChange={(open) => !open && !doomed?.busy && setDoomed(null)}
      >
        {doomed && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete {doomed.asset.id}?</DialogTitle>
              <DialogDescription>
                {doomed.asset.name} leaves the register and can no longer be
                picked for new breakdowns, rejections or PPC entries.{" "}
                {doomed.asset.events
                  ? `Its ${plural(doomed.asset.events, "logged breakdown")} and other history stay in the logs and dashboards.`
                  : "Nothing logged against it is lost."}
              </DialogDescription>
            </DialogHeader>
            {doomed.error && (
              <p
                className="mt-4 px-3.5 py-2.5 rounded-sm border border-danger-line bg-danger-bg text-danger-ink text-sm"
                role="alert"
              >
                {doomed.error}
              </p>
            )}
            <DialogFooter>
              <button
                type="button"
                onClick={() => setDoomed(null)}
                disabled={doomed.busy}
                className={buttonVariants({ variant: "secondary" })}
              >
                Cancel
              </button>
              <Button
                onClick={remove}
                loading={doomed.busy}
                loadingText="Deleting…"
                leadingIcon={
                  <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                }
                className="bg-none bg-crit border-crit hover:brightness-110"
              >
                Delete asset
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
