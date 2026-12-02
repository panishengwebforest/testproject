"use client";
import { useState, type FormEvent } from "react";
import { createStore } from "@/hooks/useLocalStorage";
import { Button } from "./Button";
const store = createStore<Record<string, string>[]>("hh-enquiries", [], (v) => (Array.isArray(v) ? v : []));
const FIELDS = [["name", "Name", "text", "name"], ["email", "Email", "email", "email"], ["subject", "Subject", "text", "off"], ["message", "Message", "area", "off"]] as const;
export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({}), [done, setDone] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()])), err: Record<string, string> = {};
    for (const [k, l] of FIELDS) if (!d[k]) err[k] = `Enter your ${l.toLowerCase()}.`;
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) err.email = "Enter a valid email address.";
    if (d.message && d.message.length < 10) err.message = "Write at least 10 characters.";
    setErrors(err); setDone(false);
    const bad = FIELDS.find(([k]) => err[k]);
    if (bad) return form.querySelector<HTMLElement>(`[name=${bad[0]}]`)?.focus();
    store.set((l) => [...l, { ...d, date: new Date().toISOString() }].slice(-20)); form.reset(); setDone(true);
  };
  return <form noValidate onSubmit={submit} className="space-y-5">
    {FIELDS.map(([k, l, t, ac]) => { const a = { id: k, name: k, className: "field mt-2", autoComplete: ac, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-e` : undefined }; return <div key={k}><label htmlFor={k} className="font-semibold">{l}</label>{t === "area" ? <textarea rows={5} {...a} /> : <input type={t} {...a} />}{errors[k] && <p id={`${k}-e`} className="mt-1.5 text-sm text-[#9b2c1f]">{errors[k]}</p>}</div>; })}
    <Button type="submit">Save enquiry</Button>
    <p role="status" className="min-h-6 text-sm">{done && "Saved in this browser as a local demo. No email has been sent."}</p>
  </form>;
}
