"use client";
import { useState } from "react";
import { createStore } from "@/hooks/useLocalStorage";
import { Button } from "@/components/common/Button";
const store = createStore<string[]>("hh-newsletter", [], (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []));
export function Newsletter() {
  const [msg, setMsg] = useState("");
  return <section className="bg-sage/40"><div className="wrap grid items-center gap-8 py-20 md:grid-cols-2"><div><h2 className="display">Stay <span className="font-light">in the glow</span></h2><p className="mt-4 text-sm leading-relaxed">This is a local demo. Your email is saved only in this browser and is not added to a real mailing list.</p></div>
    <form noValidate onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, v = String(new FormData(f).get("email")).trim(); if (!/^\S+@\S+\.\S+$/.test(v)) return setMsg("Enter a valid email address."); store.set((l) => [...new Set([...l, v])]); f.reset(); setMsg("Saved in this browser (local demo)."); }}>
      <div className="flex flex-col gap-3 sm:flex-row"><input name="email" type="email" aria-label="Email address" placeholder="Email address" className="field" /><Button type="submit">Save email</Button></div><p role="status" className="mt-3 min-h-5 text-sm">{msg}</p></form></div></section>;
}
