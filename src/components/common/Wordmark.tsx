/** Brand wordmark, set as on the pack: HARMELY bold, HARVEST regular. */
export const Wordmark = ({ className = "" }: { className?: string }) => (
  <span className={`whitespace-nowrap tracking-[0.12em] ${className}`}><span className="font-bold">HARMELY</span> <span className="font-normal">HARVEST</span></span>
);
