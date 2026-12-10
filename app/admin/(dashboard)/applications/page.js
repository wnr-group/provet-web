"use client";

import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { AlertCircle, Briefcase, Download, Eye, Mail, Search, Trash2 } from "lucide-react";
import { adminGetApplications, adminDeleteApplication, adminUpdateEnquiryStatus } from "@/components/admin/adminApi";
import { PageSpinner } from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Modal from "@/components/admin/Modal";

const LIMIT = 10;
const STATUS = {
  new: { label: "New", pill: "bg-accent-100 text-accent-700" },
  read: { label: "Read", pill: "bg-brand-50 text-brand-700" },
  resolved: { label: "Resolved", pill: "bg-mist-100 text-ink-soft" },
};

const formatDate = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const resumeHref = (id) => `/api/admin/applications/${id}/resume`;

// Applications sent from the Careers page. Each is also emailed to HR.
export default function ApplicationsAdmin() {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [result, setResult] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      adminGetApplications({ page, search, limit: LIMIT })
        .then(setResult)
        .catch((err) => setError(err.message || "Could not load the applications.")),
    [page, search]
  );

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (application, status) => {
    setError("");
    try {
      await adminUpdateEnquiryStatus(application.id, status);
      setViewing((v) => (v?.id === application.id ? { ...v, status } : v));
      await load();
    } catch (err) {
      setError(err.message || "Could not update the status.");
    }
  };

  // Opening a new application marks it as read.
  const open = (application) => {
    setViewing(application);
    if (application.status === "new") setStatus(application, "read");
  };

  const onDelete = async (application) => {
    if (!confirm(`Delete the application from ${application.name}? This can't be undone.`)) return;
    setError("");
    try {
      await adminDeleteApplication(application.id);
      setViewing(null);
      if (result.items.length === 1 && page > 1) setPage((p) => p - 1);
      else await load();
    } catch (err) {
      setError(err.message || "Could not delete the application.");
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(input.trim());
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink">Job Applications</h1>
      <p className="mt-1 text-sm text-ink-soft">Applications sent from the Careers page.</p>

      <form onSubmit={onSearch} className="relative mt-5 w-full sm:max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          className="input pl-9"
          placeholder="Search by name, position, email..."
          aria-label="Search applications"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </form>

      {error && (
        <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </p>
      )}

      <div className="mt-5">
        {!result ? (
          !error && <PageSpinner />
        ) : result.items.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={search ? "Nothing matches" : "No applications yet"}
            description={search ? "Try a different search." : "Applications sent from the Careers page will appear here."}
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-brand-100 bg-white">
              <table className="w-full min-w-[56rem] text-sm">
                <thead className="border-b border-brand-100 bg-mist-50/60 text-left text-xs uppercase tracking-wide text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Position</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Received</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Resume</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {result.items.map((a) => {
                    const status = STATUS[a.status] || STATUS.new;
                    return (
                      <tr key={a.id} className="hover:bg-mist-50/60">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => open(a)}
                            className={clsx(
                              "text-left text-ink hover:text-brand-700 hover:underline",
                              a.status === "new" ? "font-bold" : "font-medium"
                            )}
                          >
                            {a.name}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-ink">{a.position}</td>
                        <td className="px-4 py-3 text-ink-soft">
                          <a href={`mailto:${a.email}`} className="block break-all hover:text-brand-700 hover:underline">
                            {a.email}
                          </a>
                          {a.phone && <span className="block whitespace-nowrap text-xs">{a.phone}</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(a.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={clsx("badge", status.pill)}>{status.label}</span>
                        </td>
                        <td className="px-4 py-3">
                          {a.resume ? (
                            <a
                              href={resumeHref(a.id)}
                              className="btn-outline whitespace-nowrap text-xs"
                              title={a.resume.filename}
                              download
                            >
                              <Download size={14} /> Download
                            </a>
                          ) : (
                            <span className="text-ink-soft">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => open(a)}
                              aria-label={`View the application from ${a.name}`}
                              className="rounded-lg p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-700"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(a)}
                              aria-label={`Delete the application from ${a.name}`}
                              className="rounded-lg p-2 text-ink-soft hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={Math.max(1, Math.ceil(result.total / LIMIT))} onChange={setPage} />
          </>
        )}
      </div>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Job application">
        {viewing && (
          <div>
            <p className="font-semibold text-ink">{viewing.name}</p>
            <p className="text-sm text-ink-soft">
              <a href={`mailto:${viewing.email}`} className="hover:text-brand-700 hover:underline">
                {viewing.email}
              </a>
              {viewing.phone && (
                <>
                  {" · "}
                  <a href={`tel:${viewing.phone}`} className="hover:text-brand-700 hover:underline">
                    {viewing.phone}
                  </a>
                </>
              )}
            </p>
            <p className="mt-4 whitespace-pre-line break-words rounded-xl bg-mist-50/60 px-4 py-3 text-sm leading-relaxed text-ink">
              {viewing.message}
            </p>
            <p className="mt-3 text-xs text-ink-soft">Received {formatDate(viewing.createdAt)}</p>

            <label className="label mt-4" htmlFor="application-status">
              Status
            </label>
            <select
              id="application-status"
              className="input"
              value={viewing.status}
              onChange={(e) => setStatus(viewing, e.target.value)}
            >
              {Object.entries(STATUS).map(([key, s]) => (
                <option key={key} value={key}>
                  {s.label}
                </option>
              ))}
            </select>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-brand-100 pt-4">
              {viewing.resume && (
                <a href={resumeHref(viewing.id)} className="btn-primary" download>
                  <Download size={16} /> Download resume
                </a>
              )}
              <a href={`mailto:${viewing.email}`} className="btn-outline">
                <Mail size={16} /> Reply by email
              </a>
              <button type="button" onClick={() => onDelete(viewing)} className="btn-ghost text-red-600 hover:bg-red-50">
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
