import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  console.log('Seeding RetentionIQ database...');

  await prisma.auditLog.deleteMany();
  await prisma.aiRecommendation.deleteMany();
  await prisma.record.deleteMany();
  await prisma.retentionPolicy.deleteMany();
  await prisma.legalHold.deleteMany();
  await prisma.complianceStats.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: { email: 'admin@retentioniq.com', passwordHash, name: 'Compliance Admin', role: 'admin' },
  });
  await prisma.user.create({
    data: { email: 'manager@retentioniq.com', passwordHash, name: 'Records Manager', role: 'manager' },
  });

  const policies = await Promise.all([
    prisma.retentionPolicy.create({
      data: {
        name: 'HR Employee Records', description: 'Retain employee personnel files for 7 years after separation',
        category: 'HR', retentionYears: 7, legalHoldRequired: false,
        applicableTypes: ['HR Record', 'Employee File', 'Performance Review'],
        archiveRule: 'After 5 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'HR Separation Records', description: 'Retain employee exit and separation documents for 7 years',
        category: 'HR', retentionYears: 7, legalHoldRequired: false,
        applicableTypes: ['Exit Form', 'Separation Record', 'Termination Notice'],
        archiveRule: 'After 4 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'Finance Invoices', description: 'Retain invoices and billing records for 8 years',
        category: 'Finance', retentionYears: 8, legalHoldRequired: false,
        applicableTypes: ['Invoice', 'Billing Record', 'Payment Proof', 'Expense Report'],
        archiveRule: 'After 5 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'Vendor Agreements', description: 'Retain vendor contracts for 5 years after expiry',
        category: 'Procurement', retentionYears: 5, legalHoldRequired: false,
        applicableTypes: ['Vendor Agreement', 'Procurement Contract', 'Service Agreement'],
        archiveRule: 'After 3 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'Legal Contracts', description: 'Retain legal contracts for 10 years after expiry',
        category: 'Legal', retentionYears: 10, legalHoldRequired: true,
        applicableTypes: ['Contract', 'NDA', 'Legal Agreement', 'Lease'],
        archiveRule: 'After 7 years of inactivity', deleteRule: 'Requires legal review before deletion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'Customer Complaints', description: 'Retain customer complaint records for 5 years',
        category: 'Customer Service', retentionYears: 5, legalHoldRequired: false,
        applicableTypes: ['Customer Complaint', 'Case Record', 'Correspondence'],
        archiveRule: 'After 3 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'Support Cases', description: 'Retain support tickets and incident reports for 3 years',
        category: 'IT Support', retentionYears: 3, legalHoldRequired: false,
        applicableTypes: ['Support Ticket', 'Incident Report', 'Change Record'],
        archiveRule: 'After 2 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
    prisma.retentionPolicy.create({
      data: {
        name: 'General Documents', description: 'Retain general business documents for 3 years',
        category: 'General', retentionYears: 3, legalHoldRequired: false,
        applicableTypes: ['Memo', 'Meeting Minutes', 'Policy Document', 'General Upload'],
        archiveRule: 'After 2 years of inactivity', deleteRule: 'Eligible after retention completion',
      },
    }),
  ]);

  const policyMap: Record<string, typeof policies[0]> = {};
  policies.forEach((p) => { policyMap[p.category] = p; });

  const hrNames = [
    'Employee_Onboarding_Form_2019.pdf', 'Employee_Exit_Form_2018.pdf', 'Employee_Exit_Clearance_2021.pdf',
    'Performance_Review_Q3_2020.pdf', 'Employee_Handbook_Acknowledgment.pdf', 'HR_Policy_Update_2022.pdf',
    'Salary_Revision_Letter_2020.pdf', 'Leave_Application_2021.pdf', 'Employee_ID_Request_2019.pdf',
    'Background_Verification_Report.pdf', 'Offer_Letter_2017.pdf', 'Appointment_Letter_2018.pdf',
    'Employee_Separation_Notice_2020.pdf', 'HR_Compliance_Checklist.pdf', 'Training_Completion_Certificate.pdf',
    'Employee_NDA_2019.pdf', 'Probation_Confirmation_2020.pdf', 'Transfer_Letter_2021.pdf',
    'Employee_Grievance_Form_2022.pdf', 'Exit_Interview_Notes_2023.pdf', 'Payroll_Exception_Report_2020.pdf',
    'Benefits_Enrollment_2019.pdf', 'Employee_Photo_ID_Copy.pdf', 'Attendance_Summary_2021.pdf',
    'HR_Audit_Report_2022.pdf', 'Employee_Reference_Letter.pdf', 'Disciplinary_Action_Notice.pdf',
    'Employee_Survey_Results_2023.pdf', 'Contractor_Agreement_HR.pdf', 'Workers_Comp_Claim_2020.pdf',
    'FMLA_Request_2021.pdf', 'Retirement_Plan_Enrollment.pdf', 'Employee_Exit_Form_2016.pdf',
    'Performance_Improvement_Plan.pdf', 'Recruitment_Tracker_2020.xlsx', 'Job_Description_Update_2019.pdf',
    'Employee_Relocation_Package.pdf', 'Intern_Agreement_2022.pdf', 'Shift_Schedule_Template.pdf',
    'Employee_Wellness_Program.pdf', 'Diversity_Report_2023.pdf', 'New_Hire_Checklist_2018.pdf',
    'Employee_Exit_Form_2024.pdf', 'Annual_Review_Template.pdf', 'Employee_Census_Data.xlsx',
    'HR_Budget_Proposal_2023.pdf', 'Workplace_Safety_Report.pdf', 'Employee_Feedback_Form.pdf',
    'Organization_Chart_2022.pdf', 'Succession_Planning_Doc.pdf',
  ];

  const financeNames = [
    'Invoice_Q1_2017.pdf', 'Invoice_Q2_2015.pdf', 'Invoice_Q3_2018.pdf', 'Invoice_Q4_2019.pdf',
    'Purchase_Order_2020_001.pdf', 'Expense_Report_March_2021.pdf', 'Tax_Filing_2019.pdf',
    'Budget_Proposal_2023.pdf', 'Vendor_Payment_Receipt_2020.pdf', 'Accounts_Receivable_2021.xlsx',
    'Financial_Audit_Report_2022.pdf', 'Travel_Expense_Claim_2020.pdf', 'Credit_Note_2019.pdf',
    'Bank_Reconciliation_2021.pdf', 'Petty_Cash_Voucher_2020.pdf', 'Invoice_Q1_2016.pdf',
    'Annual_Revenue_Report_2022.pdf', 'Cost_Center_Analysis.xlsx', 'Payment_Authorization_2020.pdf',
    'Invoice_Dispute_Resolution.pdf', 'Procurement_Requisition_2021.pdf', 'Fixed_Asset_Register.xlsx',
    'Depreciation_Schedule_2022.pdf', 'Inter_Company_Transfer_2020.pdf', 'Payroll_Summary_2021.pdf',
    'Quarterly_Financial_Statement.pdf', 'Revenue_Forecast_2023.xlsx', 'Accounts_Payable_Aging.pdf',
    'Invoice_Q2_2014.pdf', 'Corporate_Card_Statement.pdf', 'Grant_Funding_Agreement.pdf',
    'Capital_Expenditure_Request.pdf', 'Insurance_Premium_Invoice.pdf', 'Lease_Payment_Schedule.pdf',
    'Commission_Statement_2021.pdf', 'Refund_Processing_2020.pdf', 'Tax_Exemption_Certificate.pdf',
    'Financial_Close_Checklist.pdf', 'Budget_Variance_Report.xlsx', 'Invoice_Q3_2015.pdf',
  ];

  const legalNames = [
    'Vendor_Agreement_2020.pdf', 'NDA_Client_ABC_2021.pdf', 'Master_Services_Agreement_2019.pdf',
    'Lease_Agreement_Office_2020.pdf', 'Patent_Filing_2022.pdf', 'Trademark_Registration.pdf',
    'Legal_Notice_Compliance.pdf', 'Data_Processing_Agreement.pdf', 'Licensing_Agreement_2021.pdf',
    'Non_Compete_Agreement_2020.pdf', 'Partnership_Deed_2019.pdf', 'Settlement_Agreement_2023.pdf',
    'Board_Resolution_2022.pdf', 'Power_of_Attorney.pdf', 'Corporate_Bylaws_Amendment.pdf',
    'Intellectual_Property_Assignment.pdf', 'Service_Level_Agreement_2020.pdf', 'Warranty_Terms_2021.pdf',
    'Vendor_Agreement_2018.pdf', 'Confidentiality_Agreement_2019.pdf', 'Software_License_Agreement.pdf',
    'Employment_Contract_Template.pdf', 'Regulatory_Compliance_Report.pdf', 'Legal_Opinion_Letter.pdf',
    'Contract_Amendment_2023.pdf', 'Arbitration_Agreement_2020.pdf', 'Terms_of_Service_Update.pdf',
    'Privacy_Policy_v3.pdf', 'GDPR_Compliance_Assessment.pdf', 'Subcontractor_Agreement_2021.pdf',
    'Merger_Agreement_Draft.pdf', 'Due_Diligence_Report.pdf', 'Vendor_Agreement_2015.pdf',
    'Escrow_Agreement_2020.pdf', 'Joint_Venture_Agreement.pdf',
  ];

  const customerNames = [
    'Customer_Complaint_2020_001.pdf', 'Case_Attachment_2019.pdf', 'Support_Escalation_2021.pdf',
    'Customer_Feedback_Survey.pdf', 'Complaint_Resolution_2020.pdf', 'Return_Authorization_2021.pdf',
    'Customer_Correspondence_2022.pdf', 'Service_Request_2020.pdf', 'Complaint_Investigation_2019.pdf',
    'Customer_Satisfaction_Report.pdf', 'Escalation_Matrix_2021.pdf', 'Case_Summary_2020.pdf',
    'Customer_Notice_2019.pdf', 'Warranty_Claim_2021.pdf', 'Product_Defect_Report.pdf',
    'Customer_Account_Review.pdf', 'Billing_Dispute_2020.pdf', 'Service_Cancellation_2022.pdf',
    'Customer_Onboarding_Record.pdf', 'Case_Closure_Report_2021.pdf', 'Refund_Request_2020.pdf',
    'Customer_Communication_Log.pdf', 'Loyalty_Program_Enrollment.pdf', 'Customer_Data_Export_2023.pdf',
    'Complaint_Trend_Analysis.pdf', 'Customer_Visit_Report.pdf', 'Account_Termination_2019.pdf',
    'Customer_Reference_Letter.pdf', 'SLA_Breach_Report_2021.pdf', 'Customer_Complaint_2018_005.pdf',
  ];

  const itNames = [
    'Access_Request_2021.pdf', 'Incident_Report_2020_001.pdf', 'Change_Request_CR2021_045.pdf',
    'System_Audit_Log_2022.pdf', 'Firewall_Config_Backup.pdf', 'Disaster_Recovery_Plan.pdf',
    'Penetration_Test_Report.pdf', 'Software_Inventory_2023.xlsx', 'Network_Topology_Diagram.pdf',
    'License_Compliance_Report.pdf', 'Incident_Postmortem_2021.pdf', 'Capacity_Planning_2022.pdf',
    'Data_Migration_Plan.pdf', 'SSL_Certificate_Renewal.pdf', 'Backup_Verification_Log.pdf',
    'Security_Policy_Update.pdf', 'User_Access_Review_2023.pdf', 'IT_Budget_Proposal_2022.pdf',
    'Cloud_Migration_Assessment.pdf', 'Vendor_Security_Assessment.pdf', 'Patch_Management_Log.pdf',
    'IT_Risk_Assessment_2022.pdf', 'Server_Decommission_Form.pdf', 'API_Documentation_v2.pdf',
    'DevOps_Pipeline_Config.pdf',
  ];

  const generalNames = [
    'Meeting_Minutes_Board_2022.pdf', 'Company_Policy_Handbook.pdf', 'Strategic_Plan_2023.pdf',
    'Office_Lease_Addendum.pdf', 'Annual_Report_2022.pdf', 'Press_Release_Q2_2023.pdf',
    'Brand_Guidelines_v2.pdf', 'CSR_Report_2022.pdf', 'Sustainability_Assessment.pdf',
    'Insurance_Policy_Renewal.pdf', 'Emergency_Contact_List.pdf', 'Vendor_Directory_2023.xlsx',
    'Travel_Policy_Update.pdf', 'Code_of_Conduct_2023.pdf', 'Organizational_Chart.pdf',
    'Minutes_of_AGM_2022.pdf', 'Risk_Management_Framework.pdf', 'Business_Continuity_Plan.pdf',
    'Quality_Manual_ISO9001.pdf', 'Environmental_Policy.pdf',
  ];

  const allRecords: Array<{
    names: string[]; dept: string; types: string[]; policyCategory: string;
    sensitivities: string[]; owners: string[];
  }> = [
    { names: hrNames, dept: 'HR', types: ['HR Record', 'Employee File', 'Exit Form', 'Performance Review'], policyCategory: 'HR', sensitivities: ['Confidential', 'Restricted'], owners: ['HR Operations', 'People Team', 'HR Admin'] },
    { names: financeNames, dept: 'Finance', types: ['Invoice', 'Financial Record', 'Expense Report', 'Tax Filing'], policyCategory: 'Finance', sensitivities: ['Confidential', 'Internal'], owners: ['Finance Operations', 'Accounts Team', 'Treasury'] },
    { names: legalNames, dept: 'Legal', types: ['Contract', 'NDA', 'Legal Agreement', 'Vendor Agreement'], policyCategory: 'Legal', sensitivities: ['Confidential', 'Restricted'], owners: ['Legal Operations', 'General Counsel', 'Contracts Team'] },
    { names: customerNames, dept: 'Customer Service', types: ['Customer Complaint', 'Case Record', 'Correspondence'], policyCategory: 'Customer Service', sensitivities: ['Internal', 'Confidential'], owners: ['Customer Success', 'Support Team', 'CX Operations'] },
    { names: itNames, dept: 'IT', types: ['Incident Report', 'Change Record', 'Access Request', 'Audit Log'], policyCategory: 'IT Support', sensitivities: ['Internal', 'Confidential'], owners: ['IT Operations', 'Security Team', 'Infrastructure'] },
    { names: generalNames, dept: 'General', types: ['Policy Document', 'Meeting Minutes', 'Memo', 'General Upload'], policyCategory: 'General', sensitivities: ['Internal', 'Public'], owners: ['Administration', 'Corporate Affairs', 'Office Management'] },
  ];

  const statuses = ['Active', 'Expiring Soon', 'Delete Eligible', 'Under Review', 'Archived'];
  const riskLevels = ['Low', 'Low', 'Low', 'Low', 'Medium', 'Medium', 'High', 'Critical'];
  const regions = ['US', 'US', 'US', 'EU', 'EU', 'APAC', 'UK'];
  const systems = ['ECM', 'ECM', 'SharePoint', 'Documentum', 'Box', 'OneDrive'];

  let recordCounter = 1000;
  const createdRecords: any[] = [];

  for (const group of allRecords) {
    for (const name of group.names) {
      recordCounter++;
      const createdDate = recordCounter % 4 === 0
        ? randomDate(new Date('2026-01-01'), new Date('2026-04-07'))
        : recordCounter % 3 === 0
          ? randomDate(new Date('2025-06-01'), new Date('2025-12-31'))
          : randomDate(new Date('2014-01-01'), new Date('2025-05-31'));
      const lastAccessed = randomDate(createdDate, new Date('2026-04-07'));
      const risk = pick(riskLevels);
      const isLegalHold = Math.random() < 0.15;
      const hasExpiryYear = policyMap[group.policyCategory]?.retentionYears || 3;
      const expiryDate = new Date(createdDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + hasExpiryYear);

      const now = new Date();
      const daysToExpiry = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      let status: string;
      if (isLegalHold) status = 'Active';
      else if (daysToExpiry < 0 && Math.random() < 0.5) status = 'Delete Eligible';
      else if (daysToExpiry < 90 && daysToExpiry > 0) status = 'Expiring Soon';
      else if (Math.random() < 0.05) status = 'Under Review';
      else if (Math.random() < 0.03) status = 'Archived';
      else status = 'Active';

      const isMismatch = Math.random() < 0.18;
      const assignedPolicy = isMismatch ? pick(Object.values(policyMap)) : policyMap[group.policyCategory];
      const hasMissingMeta = Math.random() < 0.12;

      const fileExt = name.split('.').pop() || 'pdf';
      const sizes = ['124 KB', '256 KB', '512 KB', '1.2 MB', '2.4 MB', '3.8 MB', '890 KB', '45 KB'];

      const record = await prisma.record.create({
        data: {
          recordId: `REC-${recordCounter}`,
          name,
          fileType: fileExt.toUpperCase(),
          recordType: pick(group.types),
          department: group.dept,
          owner: pick(group.owners),
          sensitivity: pick(group.sensitivities),
          policyId: assignedPolicy?.id,
          createdDate,
          lastAccessed,
          expiryDate,
          legalHold: isLegalHold,
          legalHoldReason: isLegalHold ? pick(['Pending litigation', 'Regulatory investigation', 'Audit requirement', 'Legal review']) : null,
          status,
          riskLevel: risk,
          tags: [group.dept, pick(group.types), pick(regions)].filter(Boolean),
          sourceSystem: pick(systems),
          region: pick(regions),
          fileSize: pick(sizes),
          language: 'English',
          metadata: hasMissingMeta ? null : { classified: true, reviewedBy: 'AI Engine', version: '1.0' },
        },
      });

      createdRecords.push({ ...record, isMismatch });
    }
  }

  console.log(`Created ${createdRecords.length} records`);

  for (const record of createdRecords) {
    let riskScore = 0;
    const explanations: string[] = [];
    const mismatches: string[] = [];

    if (!record.metadata) { riskScore += 20; explanations.push('Missing metadata fields detected'); }
    if (record.legalHold && record.status === 'Delete Eligible') { riskScore += 30; mismatches.push('Legal hold conflict'); }
    if (record.isMismatch) { riskScore += 25; mismatches.push('Policy classification may not match content type'); }

    const now = new Date();
    if (record.expiryDate && record.expiryDate < now) { riskScore += 10; explanations.push('Retention period completed'); }
    const daysSinceAccess = (now.getTime() - record.lastAccessed.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceAccess > 1095) { riskScore += 5; explanations.push('Content inactive for over 3 years'); }

    explanations.push(`Assigned to policy: ${record.policyId ? 'Yes' : 'None'}`);
    explanations.push(`Legal hold: ${record.legalHold ? 'Active' : 'None'}`);

    let suggestedAction = 'Retain';
    if (record.expiryDate && record.expiryDate < now && !record.legalHold) {
      suggestedAction = daysSinceAccess > 1825 ? 'Delete' : 'Archive';
    } else if (mismatches.length > 0 || riskScore > 50) {
      suggestedAction = 'Review';
    }

    const riskLevel = riskScore <= 25 ? 'Low' : riskScore <= 50 ? 'Medium' : riskScore <= 75 ? 'High' : 'Critical';
    const confidence = Math.max(60, 100 - riskScore + Math.floor(Math.random() * 10));

    await prisma.aiRecommendation.create({
      data: {
        recordId: record.id,
        suggestedAction,
        confidenceScore: Math.min(99, confidence),
        riskScore,
        riskLevel,
        explanation: explanations,
        policyMismatches: mismatches.length > 0 ? mismatches : undefined,
      },
    });
  }
  console.log('Created AI recommendations');

  const auditActions = ['AI Scan completed', 'Policy matched', 'Reviewed by Compliance Admin', 'Recommendation generated', 'Metadata validated', 'Classification confirmed'];
  for (const record of createdRecords.slice(0, 80)) {
    const numLogs = Math.floor(Math.random() * 4) + 1;
    for (let i = 0; i < numLogs; i++) {
      await prisma.auditLog.create({
        data: {
          recordId: record.id,
          action: pick(auditActions),
          performedBy: pick(['AI Engine', 'Compliance Admin', 'Records Manager', 'System']),
          notes: pick(['Automated scan', 'Manual review', 'Policy update', 'Quarterly audit']),
          createdAt: randomDate(new Date('2026-03-01'), new Date('2026-04-06')),
        },
      });
    }
  }
  console.log('Created audit logs');

  await prisma.legalHold.createMany({
    data: [
      { holdName: 'Litigation Hold - Smith v. Corp', matterDescription: 'Pending employment lawsuit requiring preservation of all HR separation records from 2018-2020', status: 'Active', startDate: new Date('2025-06-15'), affectedRecordIds: createdRecords.filter((r) => r.legalHold).slice(0, 10).map((r) => r.id) },
      { holdName: 'Regulatory Investigation - SEC', matterDescription: 'SEC investigation into financial reporting practices. All finance documents from 2015-2019 preserved.', status: 'Active', startDate: new Date('2025-09-01'), affectedRecordIds: createdRecords.filter((r) => r.legalHold).slice(10, 20).map((r) => r.id) },
      { holdName: 'Data Privacy Audit - GDPR', matterDescription: 'GDPR compliance audit requiring preservation of all customer data processing records', status: 'Active', startDate: new Date('2026-01-10'), affectedRecordIds: createdRecords.filter((r) => r.legalHold).slice(20, 30).map((r) => r.id) },
    ],
  });

  const [seedTotal, seedRiskGroups, seedLegalHold, seedArchive, seedDelete, seedMissingMeta, seedPolicyMismatch] = await Promise.all([
    prisma.record.count(),
    prisma.record.groupBy({ by: ['riskLevel'], _count: { id: true } }),
    prisma.record.count({ where: { legalHold: true } }),
    prisma.record.count({ where: { status: 'Active', lastAccessed: { lt: new Date(Date.now() - 365 * 2 * 24 * 60 * 60 * 1000) } } }),
    prisma.record.count({ where: { status: 'Delete Eligible', legalHold: false } }),
    prisma.record.count({ where: { metadata: { equals: null } } }),
    prisma.record.count({ where: { recommendations: { some: { policyMismatches: { not: { equals: null } } } } } }),
  ]);

  const seedRiskMap: Record<string, number> = {};
  for (const g of seedRiskGroups) seedRiskMap[g.riskLevel] = g._count.id;

  await prisma.complianceStats.create({
    data: {
      totalRecords: seedTotal,
      complianceScore: seedTotal > 0 ? Math.round(((seedTotal - (seedRiskMap['High'] || 0) - (seedRiskMap['Critical'] || 0)) / seedTotal) * 100) : 100,
      highRiskCount: (seedRiskMap['High'] || 0) + (seedRiskMap['Critical'] || 0),
      legalHoldCount: seedLegalHold,
      archiveCandidates: seedArchive,
      deleteCandidates: seedDelete,
      lowRiskCount: seedRiskMap['Low'] || 0,
      mediumRiskCount: seedRiskMap['Medium'] || 0,
      criticalRiskCount: seedRiskMap['Critical'] || 0,
      policyMismatchCount: seedPolicyMismatch,
      missingMetadataCount: seedMissingMeta,
    },
  });

  console.log('Seeding complete!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
