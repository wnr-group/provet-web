"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { useSiteText } from "@/components/SiteTextProvider";

const initialForm = (productName, t) => ({
  name: "",
  email: "",
  phone: "",
  subject: productName ? t("form.productSubject", { name: productName }) : "",
  message: productName ? t("form.productMessage", { name: productName }) : "",
});

export default function ContactForm({ productName = "" }) {
  const t = useSiteText();
  const [form, setForm] = useState(initialForm(productName, t));
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Request failed");
      setStatus("success");
      setForm(initialForm());
    } catch {
      setStatus("idle");
      setError(t("form.error"));
    }
  };

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <CheckCircle2 size={40} className="text-accent-500" />
        <h2 className="mt-4 font-display text-xl font-semibold text-ink">{t("form.sentTitle")}</h2>
        <p className="mt-2 max-w-sm text-sm text-ink-soft">
          {t("form.sentText")}
        </p>
        <button className="btn-outline mt-6" onClick={() => setStatus("idle")}>
          {t("form.again")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label">{t("form.name")}</label>
          <input required className="input" value={form.name} onChange={update("name")} placeholder={t("form.namePlaceholder")} />
        </div>
        <div>
          <label className="label">{t("form.email")}</label>
          <input
            required
            type="email"
            className="input"
            value={form.email}
            onChange={update("email")}
            placeholder="jane@clinic.com"
          />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label">{t("form.phone")}</label>
          <input className="input" value={form.phone} onChange={update("phone")} placeholder={t("form.phonePlaceholder")} />
        </div>
        <div>
          <label className="label">{t("form.subject")}</label>
          <input
            required
            className="input"
            value={form.subject}
            onChange={update("subject")}
            placeholder={t("form.subjectPlaceholder")}
          />
        </div>
      </div>
      <div>
        <label className="label">{t("form.message")}</label>
        <textarea
          required
          rows={5}
          className="input resize-none"
          value={form.message}
          onChange={update("message")}
          placeholder={t("form.messagePlaceholder")}
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={status === "submitting"} className="btn-primary w-full sm:w-auto">
        <Send size={16} /> {status === "submitting" ? t("form.sending") : t("form.send")}
      </button>
    </form>
  );
}
