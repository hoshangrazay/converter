import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import AdmZip from 'adm-zip';
import { fileURLToPath } from 'url';
import { GeminiArchitect } from './services/GeminiArchitect.js';

// ... (other imports)

app.post('/api/convert', upload.single('file'), async (req, res) => {
  try {
    const { from, to } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    const inputPath = path.join(__dirname, '..', file.path);
    let project: IRProject;

    if (file.originalname.endsWith('.zip')) {
      const parser = new HTMLParser();
      project = parser.parseZip(inputPath);
    } else {
      const htmlContent = fs.readFileSync(inputPath, 'utf-8');
      const parser = new HTMLParser();
      project = parser.parseSingle(htmlContent);
    }

    // AI ARCHITECT PHASE
    const architect = new GeminiArchitect();
    project = await architect.analyzeProject(project); // Use AI analysis

    let downloadUrl = '';
    let outputFilename = '';

    if (from === 'html' && to === 'android') {
      const generator = new AndroidProjectGenerator();
      // BUILD APK
      try {
        const workDir = path.join(__dirname, '..', 'uploads', 'builds');
        if (!fs.existsSync(workDir)) fs.mkdirSync(workDir, { recursive: true });
        
        const apkBuffer = await generator.buildApk(project, workDir);
        
        outputFilename = `${Date.now()}-app-debug.apk`;
        const outputPath = path.join(__dirname, '..', 'output', outputFilename);
        if (!fs.existsSync(path.join(__dirname, '..', 'output'))) fs.mkdirSync(path.join(__dirname, '..', 'output'));
        fs.writeFileSync(outputPath, apkBuffer);
        
        downloadUrl = `http://localhost:${PORT}/output/${outputFilename}`;
      } catch (buildError: any) {
        console.error('APK Build failed, falling back to ZIP:', buildError.message);
        // Fallback to ZIP if APK build fails (e.g. no gradle)
        const zipBuffer = generator.generate(project);
        outputFilename = `${Date.now()}-android-project.zip`;
        const outputPath = path.join(__dirname, '..', 'output', outputFilename);
        fs.writeFileSync(outputPath, zipBuffer);
        downloadUrl = `http://localhost:${PORT}/output/${outputFilename}`;
      }
    }

    res.json({
      message: 'Conversion completed!',
      details: {
        originalName: file.originalname,
        from,
        to,
        downloadUrl,
        pageCount: project.pages.length,
        pages: project.pages.map(p => p.id),
        startPage: project.initialPageId
      }
    });
  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({ error: 'Internal server error during conversion' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
