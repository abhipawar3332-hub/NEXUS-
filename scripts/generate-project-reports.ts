import * as fs from 'fs';
import * as path from 'path';
import { Document, Packer, Paragraph, HeadingLevel, TextRun, Table, TableRow, TableCell, AlignmentType, WidthType, BorderStyle } from 'docx';
import PDFKit from 'pdfkit';

async function generateDocx() {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // Title Page
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'A MAJOR PROJECT REPORT ON', size: 28, bold: true, font: 'Times New Roman' }),
            ],
            spacing: { after: 200, before: 400 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'LEXUS: ENTERPRISE WORKFLOW AUTOMATION & PROCESS ORCHESTRATION PLATFORM', size: 36, bold: true, color: '1A365D', font: 'Times New Roman' }),
            ],
            spacing: { after: 400 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Submitted in partial fulfillment of the requirements for the award of the degree of', size: 22, italics: true, font: 'Times New Roman' }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'BACHELOR OF TECHNOLOGY', size: 28, bold: true, font: 'Times New Roman' }),
            ],
            spacing: { after: 100 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'IN', size: 24, font: 'Times New Roman' }),
            ],
            spacing: { after: 100 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'COMPUTER SCIENCE AND ENGINEERING', size: 28, bold: true, font: 'Times New Roman' }),
            ],
            spacing: { after: 600 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Department of Computer Science and Engineering\n[College Name / University Name]', size: 24, font: 'Times New Roman' }),
            ],
            spacing: { after: 400 },
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Year: 2026–2027', size: 24, bold: true, font: 'Times New Roman' }),
            ],
          }),

          // Page Break
          new Paragraph({ text: '', pageBreakBefore: true }),

          // Certificate of the Guide
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CERTIFICATE OF THE GUIDE', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'This is to certify that the project report entitled "LEXUS: Enterprise Workflow Automation & Process Orchestration Platform" submitted by [Student Name(s)] in partial fulfillment of the requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering is a bonafide record of work carried out under my guidance and supervision.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 400, before: 200 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: '\n\n\nSignature of Guide\n[Guide Name]\nDesignation, Department of CSE\n[College Name]', size: 24, font: 'Times New Roman' }),
            ],
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Declaration of the Student
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'DECLARATION OF THE STUDENT', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'I/We hereby declare that this project report entitled "LEXUS: Enterprise Workflow Automation & Process Orchestration Platform", submitted in partial fulfillment of the requirements for the B.Tech degree in Computer Science and Engineering, is an authentic record of our own work. The work presented here is original and has not been submitted elsewhere for the award of any other degree or diploma.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 400, before: 200 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: '\n\n\nSignature of Student(s)\n[Student Name 1] ([Roll Number])\n[Student Name 2] ([Roll Number])', size: 24, font: 'Times New Roman' }),
            ],
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Abstract
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'ABSTRACT', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'LEXUS is a comprehensive, enterprise-grade workflow automation and business process orchestration platform engineered to enable organizations to design, validate, execute, and monitor automated operational pipelines. Built using a robust full-stack TypeScript architecture comprising Next.js, Express, Prisma ORM, and PostgreSQL, LEXUS features an interactive visual workflow builder, topological graph validation, cycle detection, conditional branching, and automated action execution (such as lead capture, data updates, follow-up generation, and notifications). Security is enforced through cryptographic scrypt password hashing and HMAC-SHA256 signed HTTPOnly session cookies. Additionally, LEXUS includes an administrative CRM for managing customer enquiries with multi-tenant workspace isolation. This project report details the system requirements, architecture, database design, module implementation, and test verification.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 400, before: 200 },
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Acknowledgement
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'ACKNOWLEDGEMENT', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'We express our deep sense of gratitude to our project guide [Guide Name] for their invaluable guidance, continuous encouragement, and technical mentorship throughout the course of this major project. We also thank the Head of Department and faculty members of the Department of Computer Science and Engineering for providing the necessary infrastructure and laboratory facilities. Finally, we thank our peers and family members for their constant support.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 400, before: 200 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: '\n\n\n[Student Name 1]\n[Student Name 2]', size: 24, font: 'Times New Roman' }),
            ],
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Table of Contents & Lists
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'TABLE OF CONTENTS', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '1. Introduction ............................................................................................ 5', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '2. Literature Survey ................................................................................... 7', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '3. System Requirement ................................................................................ 9', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '4. System Analysis & Design ...................................................................... 11', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '5. Implementation ........................................................................................ 14', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '6. Screen Shots ........................................................................................... 16', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '7. Conclusions ............................................................................................. 18', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: '8. References ............................................................................................... 19', size: 22, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: 'List of Figures & Tables', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'Figure 1.1: System Architecture Diagram .................................................... 12', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: 'Figure 1.2: Entity-Relationship Diagram .................................................... 13', size: 22, font: 'Times New Roman' })], spacing: { after: 100 } }),
          new Paragraph({ children: [new TextRun({ text: 'Table 3.1: Hardware and Software Specifications ....................................... 9', size: 22, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 1 – Introduction
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 1 – INTRODUCTION', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '1.1 Objective', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'The primary objective of LEXUS is to develop an enterprise-grade workflow automation platform that simplifies the creation, topological validation, execution, and monitoring of business processes. The platform empowers developers and operations teams to construct modular workflows with triggers, conditions, and actions while ensuring strict data isolation, secure authentication, and real-time execution telemetry.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '1.2 Relevance of the Project', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'In modern software engineering, workflow automation is crucial for eliminating repetitive operational bottlenecks, integrating disparate software systems, and ensuring repeatable execution of core business logic. LEXUS provides a type-safe, transparent, and high-performance alternative to opaque legacy automation suites, offering complete visibility into step-by-step execution traces and error handling.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '1.3 Problem Statement', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Organizations frequently suffer from data siloes, manual enquiry tracking, unvalidated business process logic, and lack of real-time audit visibility. Custom automation scripts often fail silently due to circular dependencies, lack type safety, and expose security vulnerabilities. LEXUS resolves these issues through topological graph validation, scrypt cryptographic authentication, and a structured audit logging engine.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 300 },
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 2 – Literature Survey
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 2 – LITERATURE SURVEY', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '2.1 Existing System', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Existing workflow tools (such as Zapier, Make, or custom internal cron scripts) either involve high licensing costs and vendor lock-in or lack developer-centric type safety and transparent step-level debugging. Furthermore, many traditional systems fail to enforce strict multi-tenant isolation or provide robust topological cycle detection for complex directed acyclic graphs (DAGs).',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 200 },
          }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '2.2 Proposed System', font: 'Times New Roman' })] }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'LEXUS proposes a unified full-stack TypeScript platform combining Next.js, Express, Prisma ORM, and PostgreSQL. It features compile-time and runtime Zod schema validation, topological cycle prevention, secure scrypt session authentication, test and live execution runs, and an administrative enquiry CRM inbox. This open architecture ensures complete transparency, extensibility, and robust enterprise security.',
                size: 24,
                font: 'Times New Roman',
              }),
            ],
            spacing: { after: 300 },
          }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 3 – System Requirement
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 3 – SYSTEM REQUIREMENT', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '3.1 Requirement Specification', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: '3.1.1 Hardware Specification', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '• Processor: Intel Core i5 / AMD Ryzen 5 or higher\n• RAM: Minimum 8 GB (16 GB recommended)\n• Storage: 10 GB available SSD storage\n• Network: Broadband Internet connection for package installation and cloud deployment', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),
          
          new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: '3.1.2 Software Specification', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '• Operating System: Linux (Ubuntu 22.04+), macOS, or Windows 11 (WSL2)\n• Runtime: Node.js v20+ / v22+\n• Package Manager: npm (v10+)\n• Database: PostgreSQL 16+\n• IDE: Visual Studio Code', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),

          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '3.2 Technology Used', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '• Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS\n• Backend: Express 5, TypeScript, Node.js Crypto API\n• Database & ORM: PostgreSQL, Prisma ORM 6 with Driver Adapters\n• Validation: Zod Schema Validation\n• Testing: Node.js native test runner (`node:test`)', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 4 – System Analysis & Design
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 4 – SYSTEM ANALYSIS & DESIGN', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '4.1 Problem Statement', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'Designing an automation engine requires balancing ease of use with rigorous graph execution safety, tenant data isolation, and secure session management. LEXUS solves these design constraints through clean architectural decoupling.', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),
          
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '4.2 Feasibility Study', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '• Technical Feasibility: Proven full-stack TypeScript stack with robust libraries (Next.js, Express, Prisma).\n• Economic Feasibility: Built entirely using open-source technologies with zero proprietary licensing overhead.\n• Operational Feasibility: Intuitive user interface and automated migration scripts ensure smooth deployment and operation.', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),

          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '4.3 Design and Architecture', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'LEXUS adopts a monorepo workspace architecture dividing responsibilities between the Next.js presentation layer, the Express REST API, the core workflow engine, and Prisma database models. Multi-tenant data segregation is enforced via organization-scoped foreign keys.', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 5 – Implementation
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 5 – IMPLEMENTATION', font: 'Times New Roman' })] }),
          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '5.1 Purpose', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'The implementation phase translates system design into robust, type-safe code modules adhering to software engineering best practices.', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),

          new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: '5.2 Modules', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '1. Authentication Module: Handles scrypt password hashing, verification, and HMAC-SHA256 signed session cookies.\n2. Workflow Builder Module: Manages nodes, edges, position coordinates, and graph schema validation.\n3. Workflow Execution Engine: Evaluates trigger inputs, topological traversal, condition matching, and action dispatching.\n4. Admin Enquiry CRM Module: Provides inbox management, status updates (`NEW`, `CONTACTED`, `CONVERTED`, `REJECTED`), and internal note logging.', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 6 – Screen Shots
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 6 – SCREEN SHOTS', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'This chapter presents textual descriptions and mock representations of core LEXUS user interfaces verified during system testing.', size: 24, font: 'Times New Roman' })], spacing: { after: 200 } }),
          new Paragraph({ children: [new TextRun({ text: '• Figure 6.1: Workspace Dashboard — Displays high-level workflow statistics, recent active workflows, and execution summaries.\n• Figure 6.2: Workflow Editor Canvas — Provides node configuration, branch connection editing, and live test execution triggers.\n• Figure 6.3: Execution History Timeline — Shows granular step execution timelines, duration tracking, and input/output inspection.\n• Figure 6.4: Admin Enquiry CRM — Features inbox filtering by status, contact details review, and internal status notes.', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 7 – Conclusions
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 7 – CONCLUSIONS', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: 'LEXUS successfully implements an enterprise-grade workflow automation platform. Through rigorous topological graph validation, secure cryptographic session authentication, and modular execution engines, the system provides a robust foundation for automated business operations and academic research in process orchestration.', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),

          new Paragraph({ text: '', pageBreakBefore: true }),

          // Chapter 8 – References
          new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: 'CHAPTER 8 – REFERENCES', font: 'Times New Roman' })] }),
          new Paragraph({ children: [new TextRun({ text: '1. Next.js Documentation, "App Router and Server Components", Vercel Inc.\n2. Prisma Documentation, "Prisma ORM and Driver Adapters", Prisma Data.\n3. Express.js Guide, "Routing and Middleware Architecture", OpenJS Foundation.\n4. Zod TypeScript-first Schema Validation, https://zod.dev/\n5. Node.js API Reference, "Crypto Module Specifications", Node.js Foundation.', size: 24, font: 'Times New Roman' })], spacing: { after: 300 } }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(process.cwd(), 'LEXUS_Major_Project_I_Report.docx'), buffer);
  console.log('Successfully generated LEXUS_Major_Project_I_Report.docx');
}

async function generatePdf() {
  const doc = new PDFKit({ margin: 50, size: 'A4' });
  const stream = fs.createWriteStream(path.join(process.cwd(), 'LEXUS_Major_Project_I_Report.pdf'));
  doc.pipe(stream);

  // Title Page
  doc.fontSize(16).font('Times-Bold').text('A MAJOR PROJECT REPORT ON', { align: 'center' });
  doc.moveDown(1);
  doc.fontSize(22).fillColor('#1A365D').text('LEXUS: ENTERPRISE WORKFLOW AUTOMATION & PROCESS ORCHESTRATION PLATFORM', { align: 'center' });
  doc.fillColor('#000000');
  doc.moveDown(2);
  doc.fontSize(14).font('Times-Italic').text('Submitted in partial fulfillment of the requirements for the award of the degree of', { align: 'center' });
  doc.moveDown(1);
  doc.fontSize(18).font('Times-Bold').text('BACHELOR OF TECHNOLOGY', { align: 'center' });
  doc.fontSize(14).font('Times-Roman').text('IN', { align: 'center' });
  doc.fontSize(18).font('Times-Bold').text('COMPUTER SCIENCE AND ENGINEERING', { align: 'center' });
  doc.moveDown(3);
  doc.fontSize(14).font('Times-Roman').text('Department of Computer Science and Engineering\n[College Name / University Name]', { align: 'center' });
  doc.moveDown(2);
  doc.fontSize(14).font('Times-Bold').text('Year: 2026–2027', { align: 'center' });

  doc.addPage();
  // Certificate
  doc.fontSize(18).font('Times-Bold').text('CERTIFICATE OF THE GUIDE', { align: 'left' });
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('This is to certify that the project report entitled "LEXUS: Enterprise Workflow Automation & Process Orchestration Platform" submitted by [Student Name(s)] in partial fulfillment of the requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering is a bonafide record of work carried out under my guidance and supervision.', { lineGap: 6 });
  doc.moveDown(4);
  doc.text('Signature of Guide\n[Guide Name]\nDesignation, Department of CSE\n[College Name]');

  doc.addPage();
  // Declaration
  doc.fontSize(18).font('Times-Bold').text('DECLARATION OF THE STUDENT', { align: 'left' });
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('I/We hereby declare that this project report entitled "LEXUS: Enterprise Workflow Automation & Process Orchestration Platform", submitted in partial fulfillment of the requirements for the B.Tech degree in Computer Science and Engineering, is an authentic record of our own work. The work presented here is original and has not been submitted elsewhere for the award of any other degree or diploma.', { lineGap: 6 });
  doc.moveDown(4);
  doc.text('Signature of Student(s)\n[Student Name 1] ([Roll Number])\n[Student Name 2] ([Roll Number])');

  doc.addPage();
  // Abstract
  doc.fontSize(18).font('Times-Bold').text('ABSTRACT', { align: 'left' });
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('LEXUS is a comprehensive, enterprise-grade workflow automation and business process orchestration platform engineered to enable organizations to design, validate, execute, and monitor automated operational pipelines. Built using a robust full-stack TypeScript architecture comprising Next.js, Express, Prisma ORM, and PostgreSQL, LEXUS features an interactive visual workflow builder, topological graph validation, cycle detection, conditional branching, and automated action execution. Security is enforced through cryptographic scrypt password hashing and HMAC-SHA256 signed HTTPOnly session cookies. Additionally, LEXUS includes an administrative CRM for managing customer enquiries with multi-tenant workspace isolation. This project report details the system requirements, architecture, database design, module implementation, and test verification.', { lineGap: 6 });

  doc.addPage();
  // Acknowledgement
  doc.fontSize(18).font('Times-Bold').text('ACKNOWLEDGEMENT', { align: 'left' });
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('We express our deep sense of gratitude to our project guide [Guide Name] for their invaluable guidance, continuous encouragement, and technical mentorship throughout the course of this major project. We also thank the Head of Department and faculty members of the Department of Computer Science and Engineering for providing the necessary infrastructure and laboratory facilities. Finally, we thank our peers and family members for their constant support.', { lineGap: 6 });
  doc.moveDown(4);
  doc.text('[Student Name 1]\n[Student Name 2]');

  doc.addPage();
  // Chapters
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 1 – INTRODUCTION');
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('1.1 Objective');
  doc.fontSize(12).font('Times-Roman').text('The primary objective of LEXUS is to develop an enterprise-grade workflow automation platform that simplifies the creation, topological validation, execution, and monitoring of business processes.', { lineGap: 4 });
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('1.2 Relevance of the Project');
  doc.fontSize(12).font('Times-Roman').text('In modern software engineering, workflow automation is crucial for eliminating repetitive operational bottlenecks, integrating disparate software systems, and ensuring repeatable execution of core business logic.', { lineGap: 4 });
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('1.3 Problem Statement');
  doc.fontSize(12).font('Times-Roman').text('Organizations frequently suffer from data siloes, manual enquiry tracking, unvalidated business process logic, and lack of real-time audit visibility.', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 2 – LITERATURE SURVEY');
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('2.1 Existing System');
  doc.fontSize(12).font('Times-Roman').text('Existing workflow tools either involve high licensing costs and vendor lock-in or lack developer-centric type safety and transparent step-level debugging.', { lineGap: 4 });
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('2.2 Proposed System');
  doc.fontSize(12).font('Times-Roman').text('LEXUS proposes a unified full-stack TypeScript platform combining Next.js, Express, Prisma ORM, and PostgreSQL with robust Zod validation and topological cycle prevention.', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 3 – SYSTEM REQUIREMENT');
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('3.1 Requirement Specification');
  doc.fontSize(12).font('Times-Roman').text('• Hardware: Intel Core i5 / AMD Ryzen 5, 8GB RAM, 10GB SSD\n• Software: Node.js v20+, PostgreSQL 16+, Next.js 16, Express 5, Prisma ORM', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 4 – SYSTEM ANALYSIS & DESIGN');
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('4.3 Design and Architecture');
  doc.fontSize(12).font('Times-Roman').text('LEXUS adopts a monorepo workspace architecture dividing responsibilities between the Next.js presentation layer, the Express REST API, the core workflow engine, and Prisma database models.', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 5 – IMPLEMENTATION');
  doc.moveDown(1);
  doc.fontSize(14).font('Times-Bold').text('5.2 Modules');
  doc.fontSize(12).font('Times-Roman').text('1. Authentication Module: scrypt hashing & session cookies.\n2. Workflow Builder Module: node graphs & Zod validation.\n3. Workflow Execution Engine: topological traversal & condition matching.\n4. Admin Enquiry CRM: inbox management & status updates.', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 6 – SCREEN SHOTS');
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('• Workspace Dashboard\n• Workflow Editor Canvas\n• Execution History Timeline\n• Admin Enquiry CRM Inbox', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 7 – CONCLUSIONS');
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('LEXUS successfully implements an enterprise-grade workflow automation platform, serving as a robust foundation for automated business operations and academic research in process orchestration.', { lineGap: 4 });

  doc.addPage();
  doc.fontSize(18).font('Times-Bold').text('CHAPTER 8 – REFERENCES');
  doc.moveDown(1);
  doc.fontSize(12).font('Times-Roman').text('1. Next.js Documentation, Vercel Inc.\n2. Prisma Documentation, Prisma Data.\n3. Express.js Guide, OpenJS Foundation.\n4. Zod Schema Validation, https://zod.dev/\n5. Node.js API Reference, Node.js Foundation.', { lineGap: 4 });

  doc.end();
  console.log('Successfully generated LEXUS_Major_Project_I_Report.pdf');
}

async function run() {
  await generateDocx();
  await generatePdf();
}

run().catch(console.error);
