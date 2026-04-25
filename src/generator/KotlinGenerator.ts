import { IRComponent, IRProject } from '../parser/types.js';

export class KotlinGenerator {
  generate(project: IRProject): string {
    return `
package com.example.convertedapp

import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.material.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun MainView() {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        ${this.generateComponent(project.root)}
    }
}
    `.trim();
  }

  private generateComponent(component: IRComponent): string {
    let code = '';
    const childrenCode = component.children.map(c => this.generateComponent(c)).join('\n');

    switch (component.type) {
      case 'Container':
        code = `Box(modifier = Modifier.padding(8.dp)) {\n    ${childrenCode}\n}`;
        break;
      case 'Text':
        code = `Text(text = "${component.props.text || ''}", fontSize = 18.sp, color = Color.Black)`;
        break;
      case 'Button':
        code = `Button(onClick = { /* TODO */ }) {\n    Text("${component.props.text || 'Button'}")\n}`;
        break;
      case 'Input':
        code = `OutlinedTextField(value = "", onValueChange = {}, label = { Text("${component.props.placeholder || 'Input'}") })`;
        break;
      default:
        code = childrenCode;
    }
    return code;
  }
}
