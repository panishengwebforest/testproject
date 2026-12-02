import { Reveal } from "./Reveal";
/** Bold + light pairing mirrors the HARMELY HARVEST wordmark on pack. */
export function SectionHeading({ bold, light, text, as: Tag = "h2", className = "" }: { bold: string; light?: string; text?: string; as?: "h1" | "h2"; className?: string }) {
  return (
    <Reveal className={`max-w-2xl ${className}`}>
      <Tag className="display">{bold} {light && <span className="font-light">{light}</span>}</Tag>
      {text && <p className="mt-5 max-w-prose leading-relaxed opacity-80">{text}</p>}
    </Reveal>
  );
}
