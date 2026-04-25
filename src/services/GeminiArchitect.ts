
import { aiModel } from '../config/ai.js';
import { IRProject, IRPage, IRComponent } from '../parser/types.js';

export class GeminiArchitect {
  async analyzeProject(project: IRProject): Promise<IRProject> {
    console.log('Gemini Architect: Analyzing project structure...');
    const redesignedPages: IRPage[] = [];

    for (const page of project.pages) {
      console.log(`Gemini Architect: Planning UI for page [${page.id}]...`);
      
      const prompt = `
        You are an expert Android Jetpack Compose UI/UX designer.
        Analyze the following web page structure and provide a JSON output representing an optimized mobile-native Compose UI.
        
        Web Page ID: ${page.id}
        Page Title: ${page.title}
        Original Structure (JSON IR): ${JSON.stringify(page.root)}

        Your task:
        1. Identify the primary purpose of this page (e.g., Login, Dashboard, Settings, List View, Detail View).
        2. Design a professional, high-fidelity Android Jetpack Compose UI for this page.
        3. Ensure the UI is optimized for mobile screens (responsive, good use of vertical space, clear navigation).
        4. Add state management for input fields (like username/password) and basic interactions (like button clicks).
        5. Structure the output as a JSON object matching the IR schema: { "type": "Container", "props": { "backgroundColor": "string", "padding": "string" }, "children": [...] }.
        6. For sensitive inputs like passwords, use appropriate visual transformations (e.g., hide text).
        7. If the page contains forms or lists, plan for state persistence or navigation actions.

        RETURN ONLY the JSON object. Do not include any explanations outside the JSON.
      `;

      try {
        const result = await aiModel.generateContent(prompt);
        const responseText = result.response.text();
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
          const redesignedRoot = JSON.parse(jsonMatch[0]);
          redesignedPages.push({
            ...page,
            root: redesignedRoot
          });
          console.log(`Gemini Architect: Page [${page.id}] planned successfully.`);
        } else {
          console.warn(`Gemini Architect: Could not parse AI response for [${page.id}]. Keeping original.`);
          redesignedPages.push(page);
        }
      } catch (error) {
        console.error(`Gemini Architect: Error planning page [${page.id}]:`, error);
        redesignedPages.push(page);
      }
    }

    return {
      ...project,
      pages: redesignedPages
    };
  }
}
