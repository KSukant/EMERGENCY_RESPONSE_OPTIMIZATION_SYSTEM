/** A changed number or word rolls in from below. */
export const Roll = ({ children }: { children: string | number }) => (
  <span key={children} className="roll">
    {children}
  </span>
);
