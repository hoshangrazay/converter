import * as cheerio from 'cheerio';
import { IRComponent, IRProject, IRPage } from './types.js';
import AdmZip from 'adm-zip';
import path from 'path';

export class HTMLParser {
  parseZip(zipPath: string): IRProject {
    const zip = new AdmZip(zipPath);
    const zipEntries = zip.getEntries();
    const pages: IRPage[] = [];

    zipEntries.forEach(entry => {
      if (entry.entryName.endsWith('.html')) {
        const content = entry.getData().toString('utf8');
        const fileName = path.basename(entry.entryName, '.html');
        const page = this.parsePage(content, fileName);
        pages.push(page);
      }
    });

    if (pages.length === 0) {
      // Fallback if no HTML found
      pages.push(this.parsePage('<html><body><h1>No HTML files found in ZIP</h1></body></html>', 'index'));
    }

    // Smart Landing Page Heuristic
    const homeOrder = ['login', 'home', 'index', 'dashboard', 'admin_dashboard'];
    let startId = pages[0].id;
    
    for (const target of homeOrder) {
      const found = pages.find(p => p.id.toLowerCase().includes(target));
      if (found) {
        startId = found.id;
        break;
      }
    }

    return {
      name: 'ConvertedProject',
      pages,
      initialPageId: startId
    };
  }

  parseSingle(content: string): IRProject {
    const page = this.parsePage(content, 'index');
    return {
      name: 'ConvertedProject',
      pages: [page],
      initialPageId: 'index'
    };
  }

  private parsePage(htmlContent: string, id: string): IRPage {
    const $ = cheerio.load(htmlContent);
    const rootElement = $('body');
    const title = $('title').text() || id;
    
    return {
      id,
      title,
      root: this.parseElement($, rootElement[0])
    };
  }

  private parseElement($: cheerio.CheerioAPI, element: any): IRComponent {
    const node = $(element);
    const tagName = element.name?.toLowerCase();
    
    let type: IRComponent['type'] = 'Container';
    const props: any = {};
    const children: IRComponent[] = [];

    // Map Tags
    if (tagName === 'button') type = 'Button';
    else if (['p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) type = 'Text';
    else if (tagName === 'input') type = 'Input';
    else if (tagName === 'img') type = 'Image';
    else if (tagName === 'a') {
      type = 'Link';
      props.href = node.attr('href')?.replace('.html', ''); // Match page IDs
    }
    else type = 'Container';

    // Extract Text Content
    const ownText = node.clone().children().remove().end().text().trim();
    if (ownText) {
      props.text = ownText;
    }

    // Extract Basic Styles
    const styleAttr = node.attr('style');
    if (styleAttr) {
      const styles = styleAttr.split(';').reduce((acc: any, style) => {
        const parts = style.split(':');
        if (parts.length >= 2) {
          const key = parts[0].trim();
          const value = parts.slice(1).join(':').trim();
          acc[key] = value;
        }
        return acc;
      }, {});

      props.backgroundColor = styles['background-color'] || styles['background'];
      props.color = styles['color'];
      props.fontSize = styles['font-size'];
      props.padding = styles['padding'];
    }

    if (tagName === 'input') {
      props.placeholder = node.attr('placeholder');
    }

    if (tagName === 'img') {
      props.src = node.attr('src') || node.attr('data-src');
    }

    // Recursively parse children
    node.children().each((i, el) => {
      children.push(this.parseElement($, el));
    });

    return { type, props, children };
  }
}
