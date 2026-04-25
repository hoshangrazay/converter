import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

async function runAutoTest() {
  const filePath = path.join(process.cwd(), '..', 'aarc.zip');
  console.log('Starting test...');
  const formData = new FormData();
  formData.append('file', fs.createReadStream(filePath));
  formData.append('from', 'html');
  formData.append('to', 'android');

  try {
    const response = await axios.post('http://localhost:5000/api/convert', formData, {
      headers: formData.getHeaders(),
      timeout: 600000 
    });

    console.log('Response:', JSON.stringify(response.data, null, 2));
    if (response.data.details.downloadUrl.endsWith('.apk')) {
      console.log('VICTORY!');
    } else {
      console.log('FAILED (ZIP)');
    }
  } catch (e: any) {
    console.error('ERROR DETAIL:', e.response?.data || e.message);
  }
}

runAutoTest();
