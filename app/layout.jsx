import './globals.css';

export const metadata = {
  title: 'AuthScan — Web Authentication Component Detector',
  description:
    'Analyze any website for login forms and authentication components.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased font-sans">{children}</body>
    </html>
  );
}
