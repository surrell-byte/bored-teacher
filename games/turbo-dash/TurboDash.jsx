export default function TurboDash({ width = '100%', height = '100dvh' }) {
  return (
    <iframe
      title="Turbo Dash"
      src="/assets/games/turbo-dash/turbo-dash.html"
      onLoad={(event) => event.currentTarget.contentWindow?.focus()}
      style={{ display: 'block', width, height, border: 0 }}
    />
  );
}
