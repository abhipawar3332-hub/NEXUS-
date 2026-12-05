'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandMark } from '../brand-mark';
import { EnquiryForm } from './enquiry-form';

export default function EnquirePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      question: 'How quickly will the NEXUS team respond to my enquiry?',
      answer: 'Our workflow specialists typically review and respond to incoming enquiries within 2–4 business hours during standard operating hours.',
    },
    {
      question: 'Can I request a personalized technical demo for my team?',
      answer: 'Yes! Select "Product Demo" or "Enterprise Solution" in the enquiry form, and our solutions architects will schedule a tailored walkthrough of NEXUS workflow capabilities.',
    },
    {
      question: 'Is my company data secure when submitting requirements?',
      answer: 'All submissions are encrypted in transit and stored securely in compliance with rigorous enterprise data governance and privacy standards.',
    },
    {
      question: 'Do you offer custom workflow node development for enterprise clients?',
      answer: 'We provide custom integration development and dedicated support for enterprise teams looking to orchestrate proprietary systems through NEXUS.',
    },
  ];

  return (
    <div className="saas-enquiry-layout">
      {/* Header */}
      <header className="enquiry-header section-wrap">
        <Link className="brand" href="/" aria-label="NEXUS home">
          <BrandMark />
          <span>NEXUS</span>
        </Link>
        <div className="enquiry-header-actions">
          <Link className="text-link" href="/login">
            Sign in
          </Link>
          <Link className="header-cta" href="/register">
            Get Started <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      {/* Section 1 – Hero */}
      <section className="saas-hero section-wrap">
        <div className="saas-hero-copy">
          <span className="eyebrow app-eyebrow">
            <span /> ENTERPRISE SOLUTIONS & SUPPORT
          </span>
          <h1>Let&apos;s Build Something Powerful Together</h1>
          <p>
            Tell us about your requirements. Our team will help you discover the right workflow automation solution.
          </p>
        </div>
        <div className="saas-hero-visual" aria-hidden="true">
          <div className="workflow-preview-node-card">
            <div className="preview-node-header">
              <span className="node-status-dot" />
              <strong>NEXUS Orchestrator</strong>
              <small>Live Active</small>
            </div>
            <div className="preview-node-body">
              <div className="node-step-row">
                <span>01. Trigger</span>
                <strong>Customer Enquiry Intake</strong>
              </div>
              <div className="node-step-row">
                <span>02. Condition</span>
                <strong>Enterprise Group Size &gt; 50</strong>
              </div>
              <div className="node-step-row success">
                <span>03. Action</span>
                <strong>Auto-Route to Solutions Architect ✓</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 – Enquiry Form */}
      <section className="saas-form-section section-wrap" id="form">
        <div className="saas-form-container">
          <div className="saas-form-header">
            <h2>Send us your enquiry</h2>
            <p>Fill out the form below and our team will get back to you shortly.</p>
          </div>
          <EnquiryForm />
        </div>
      </section>

      {/* Section 3 – Contact Information */}
      <section className="saas-contact-section section-wrap">
        <div className="section-title-center">
          <span className="eyebrow app-eyebrow"><span /> DIRECT CHANNELS</span>
          <h2>Professional Contact Channels</h2>
          <p>Reach out directly to the right department for prompt assistance.</p>
        </div>
        <div className="saas-contact-grid">
          <article className="saas-contact-card">
            <div className="contact-icon">✉</div>
            <h3>Contact Support</h3>
            <p>For assistance with active workflows, executions, or account management.</p>
            <a href="mailto:support@nexus.local" className="contact-link">support@nexus.local</a>
          </article>
          <article className="saas-contact-card">
            <div className="contact-icon">▶</div>
            <h3>Product Demo</h3>
            <p>Schedule a guided demonstration of NEXUS workflow automation engines.</p>
            <a href="mailto:demo@nexus.local" className="contact-link">demo@nexus.local</a>
          </article>
          <article className="saas-contact-card">
            <div className="contact-icon">◇</div>
            <h3>Business Enquiries</h3>
            <p>Explore partnerships, enterprise licensing, and custom deployments.</p>
            <a href="mailto:sales@nexus.local" className="contact-link">sales@nexus.local</a>
          </article>
          <article className="saas-contact-card">
            <div className="contact-icon">⚙</div>
            <h3>Technical Assistance</h3>
            <p>Connect with our solutions engineering team for architecture reviews.</p>
            <a href="mailto:tech@nexus.local" className="contact-link">tech@nexus.local</a>
          </article>
        </div>
      </section>

      {/* Section 4 – Why NEXUS */}
      <section className="saas-features-section section-wrap">
        <div className="section-title-center">
          <span className="eyebrow app-eyebrow"><span /> ADVANTAGE</span>
          <h2>Why Organizations Choose NEXUS</h2>
          <p>Engineered for reliability, speed, and uncompromising scalability.</p>
        </div>
        <div className="saas-feature-grid">
          <article className="saas-feature-card">
            <div className="feature-glyph">⚡</div>
            <h3>Intelligent Workflow Automation</h3>
            <p>Define conditional branches, trigger secure webhooks, and automate complex operational pipelines with sub-millisecond execution engines.</p>
          </article>
          <article className="saas-feature-card">
            <div className="feature-glyph">🛡</div>
            <h3>Simplified Process Management</h3>
            <p>Gain total operational visibility with centralized step timelines, automated error recovery, and robust execution history logs.</p>
          </article>
          <article className="saas-feature-card">
            <div className="feature-glyph">📈</div>
            <h3>Scalable Business Solutions</h3>
            <p>Designed to scale effortlessly from startup teams to multinational enterprise operations without sacrificing security or performance.</p>
          </article>
        </div>
      </section>

      {/* Section 5 – FAQ */}
      <section className="saas-faq-section section-wrap">
        <div className="section-title-center">
          <span className="eyebrow app-eyebrow"><span /> FAQ</span>
          <h2>Frequently Asked Questions</h2>
          <p>Everything you need to know about getting started with NEXUS.</p>
        </div>
        <div className="saas-faq-list">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={faq.question}
                className={`faq-accordion-item${isOpen ? ' open' : ''}`}
                onClick={() => setOpenFaq(isOpen ? null : index)}
              >
                <div className="faq-question-row">
                  <h3>{faq.question}</h3>
                  <span className="faq-toggle-icon" aria-hidden="true">
                    {isOpen ? '−' : '＋'}
                  </span>
                </div>
                {isOpen && <p className="faq-answer">{faq.answer}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 6 – Footer */}
      <footer className="site-footer section-wrap">
        <div className="footer-top">
          <Link className="brand" href="/" aria-label="NEXUS home">
            <BrandMark />
            <span>NEXUS</span>
          </Link>
          <div className="footer-nav">
            <Link href="/">Home</Link>
            <Link href="/app/dashboard">Workspace</Link>
            <Link href="/app/workflows">Workflows</Link>
            <Link href="/app/templates">Templates</Link>
            <Link href="/enquire">Enquire</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} NEXUS Automation Platform. All rights reserved.</p>
          <span className="footer-contact">Secure Enterprise Infrastructure</span>
        </div>
      </footer>
    </div>
  );
}
