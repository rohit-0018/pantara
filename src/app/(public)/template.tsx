// The public pages arrive with the same short rise as a member's (globals .route-in): a template remounts per place, a layout would not.
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <div className="route-in min-w-0">{children}</div>;
}
