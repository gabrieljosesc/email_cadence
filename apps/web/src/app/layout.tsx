import './globals.css';

export const metadata = {
  title: 'Email Cadence',
  description: 'Manage cadences and enrollments',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
