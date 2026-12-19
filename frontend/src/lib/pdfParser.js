/**
 * Client-side resume text extractor for .txt, .md, and .pdf files.
 * Keeps the AWS Lambda deployment package ultra-light (zero native C deps)
 * while the original file can still be archived securely to Amazon S3.
 */
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function extractTextFromFile(file) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    return await file.text();
  }

  if (lower.endsWith('.pdf')) {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 8); i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const lines = content.items.map((item) => item.str).join(' ');
      pages.push(lines);
    }
    const merged = pages.join('\n\n').trim();
    if (!merged) {
      throw new Error('This PDF appears to be scanned/image-only. Please paste your resume text instead.');
    }
    return merged;
  }

  throw new Error('Supported file types: .pdf, .txt, or .md');
}
