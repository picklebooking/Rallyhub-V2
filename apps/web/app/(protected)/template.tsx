export default function ProtectedTemplate({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="flex min-w-0 flex-col gap-5 overflow-x-hidden">{children}</div>
}
