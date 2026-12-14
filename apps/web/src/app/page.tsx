import { ChannelType } from '@orderwise/shared';

export default function HomePage() {
  const channels = Object.values(ChannelType);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Orderwise</h1>
        <p className="text-sm text-slate-600">
          AI-powered omnichannel sales and inventory assistant.
        </p>
        <div className="flex justify-center gap-2 text-xs text-slate-500">
          {channels.map((channel) => (
            <span
              key={channel}
              className="rounded-md border border-slate-200 px-2.5 py-1"
            >
              {channel}
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}

