const fs = require('fs');

function generateSamplePdf(filename, docTitle, orgName, fields) {
  let content = 'BT\n';
  content += '/F1 14 Tf\n50 740 Td\n(' + orgName.replace(/[()\\\\]/g, '\\$&') + ') Tj\n';
  content += '/F1 11 Tf\n0 -22 Td\n(' + docTitle.replace(/[()\\\\]/g, '\\$&') + ') Tj\n';
  content += '0 -15 Td\n(----------------------------------------------------------------------------------------------------) Tj\n';
  content += '/F1 10 Tf\n';
  fields.forEach(f => {
    content += '0 -22 Td\n(' + f.replace(/[()\\\\]/g, '\\$&') + ') Tj\n';
  });
  content += '0 -35 Td\n(This is an official research grant sanction letter registered in Ramaiah IQAC records.) Tj\n';
  content += 'ET';

  const streamLength = Buffer.byteLength(content);

  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  const obj3 = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n';
  const obj4 = '4 0 obj\n<< /Length ' + streamLength + ' >>\nstream\n' + content + '\nendstream\nendobj\n';
  const obj5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';

  let offset = 9;
  const offsets = [0];

  offsets.push(offset); offset += Buffer.byteLength(obj1);
  offsets.push(offset); offset += Buffer.byteLength(obj2);
  offsets.push(offset); offset += Buffer.byteLength(obj3);
  offsets.push(offset); offset += Buffer.byteLength(obj4);
  offsets.push(offset); offset += Buffer.byteLength(obj5);

  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) {
    xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }

  const trailer = 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + offset + '\n%%EOF\n';
  const fullPdf = '%PDF-1.4\n' + obj1 + obj2 + obj3 + obj4 + obj5 + xref + trailer;

  fs.writeFileSync(filename, Buffer.from(fullPdf));
  console.log('Saved PDF:', filename, 'size:', fs.statSync(filename).size);
}

generateSamplePdf(
  'aiml_grant.pdf',
  'Sanction Order - Research Promotion Scheme (RPS) 2024-25',
  'ALL INDIA COUNCIL FOR TECHNICAL EDUCATION (AICTE), NEW DELHI',
  [
    'Sanction Order No: AICTE/RIFD/RPS-POLICY-1/2024/AIML-089',
    'Date: 14th March 2024',
    'Principal Investigator (PI): Dr. Anita Kanavalli, Professor',
    'Co-Principal Investigator (Co-PI): Dr. Annapurna P. Patil',
    'Department: Department of Computer Science and Engineering (AIML)',
    'Institution: M S Ramaiah Institute of Technology, Bangalore',
    'Project Title: "Deep Learning and Generative AI Architectures for Multilingual Clinical Decision Support"',
    'Sanctioning Authority: AICTE (All India Council for Technical Education)',
    'Sanctioned Grant Amount: Rs. 15,50,000/- (Rupees Fifteen Lakhs Fifty Thousand only)',
    'Duration: 3 Years (2024 - 2027)'
  ]
);

generateSamplePdf(
  'dsa_grant.pdf',
  'Core Research Grant (CRG) - Sanction Letter 2023',
  'SCIENCE AND ENGINEERING RESEARCH BOARD (SERB), GOVT. OF INDIA',
  [
    'File Number: CRG/2023/004812',
    'Date of Sanction: 12 October 2023',
    'Principal Investigator (PI): Dr. S. S. Sannakki, Associate Professor',
    'Co-Principal Investigator (Co-PI): Dr. K. R. Venugopal',
    'Department: Department of Computer Science and Engineering (Data Structures)',
    'Institution: M S Ramaiah Institute of Technology, Bangalore',
    'Project Title: "High-Performance Parallel Graph Data Structures and Dynamic Shortest Path Algorithms for Distributed Networks"',
    'Sanctioning Authority: SERB (Science and Engineering Research Board)',
    'Total Sanctioned Amount: Rs. 12,00,000/- (Rupees Twelve Lakhs only)',
    'Duration: 2 Years (2023 - 2025)'
  ]
);
