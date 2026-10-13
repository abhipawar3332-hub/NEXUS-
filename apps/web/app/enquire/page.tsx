import Link from 'next/link';
import { BrandMark } from '../brand-mark';
import { EnquiryForm } from './enquiry-form';

export default function EnquirePage() {
  return (
    <main className="enquiry-page">
      <header className="enquiry-header">
        <Link className="brand" href="/" aria-label="NEXUS home">
          <BrandMark />
          <span>NEXUS</span>
        </Link>
        <Link className="text-link" href="/login">
          Open your workspace
        </Link>
      </header>
      <section className="enquiry-content">
        <span className="section-label">TALK TO THE NEXUS TEAM</span>
        <h1>Tell us what you&apos;re working on.</h1>
        <p>
          Send a question or describe the workflow you want to improve. Our team
          will follow up using the contact details you provide.
        </p>
        <EnquiryForm />
      </section>
    </main>
  );
}
