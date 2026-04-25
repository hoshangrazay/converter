import { IRProject, IRComponent, IRPage } from '../parser/types.js';
import AdmZip from 'adm-zip';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

export class AndroidProjectGenerator {
  private componentCounter = 0;

  generate(project: IRProject): Buffer {
    const zip = new AdmZip();
    this.addProjectFiles(zip, project);
    return zip.toBuffer();
  }

  async buildApk(project: IRProject, workDir: string): Promise<Buffer> {
    const timestamp = Date.now();
    const projectDir = path.join(workDir, `project-${timestamp}`);
    if (!fs.existsSync(projectDir)) fs.mkdirSync(projectDir, { recursive: true });

    const zip = new AdmZip();
    this.addProjectFiles(zip, project);
    zip.extractAllTo(projectDir, true);

    const sdkPath = "C:\\\\android-sdk";
    fs.writeFileSync(path.join(projectDir, 'local.properties'), `sdk.dir=${sdkPath}`);
    fs.writeFileSync(path.join(projectDir, 'gradle.properties'), "android.useAndroidX=true\nandroid.enableJetifier=true\nkapt.incremental.apt=true");

    const manifestPath = path.join(projectDir, 'app/src/main/AndroidManifest.xml');
    const ns = "http://schemas." + "android" + ".com/apk/res/android";
    const cleanManifest = `<?xml version="1.0" encoding="utf-8"?><manifest xmlns:android="${ns}" package="com.example.convertedapp"><uses-permission android:name="android.permission.INTERNET"/><application android:allowBackup="true" android:label="App" android:theme="@android:style/Theme.Material.Light.NoActionBar"><activity android:name="com.example.convertedapp.MainActivity" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>`;
    fs.writeFileSync(manifestPath, cleanManifest, 'utf8');

    try {
      console.log('Starting APK build in', projectDir);
      const gradlePath = 'C:\\\\gradle\\\\gradle-7.5.1\\\\bin\\\\gradle.bat';
      execSync(`"${gradlePath}" assembleDebug`, { 
        cwd: projectDir, 
        stdio: 'inherit',
        env: { ...process.env, ANDROID_HOME: 'C:\\\\android-sdk', JAVA_HOME: 'C:\\\\Program Files\\\\Microsoft\\\\jdk-17.0.18.8-hotspot' } 
      });
      const apkPath = path.join(projectDir, 'app/build/outputs/apk/debug/app-debug.apk');
      if (fs.existsSync(apkPath)) {
        return fs.readFileSync(apkPath);
      } else {
        throw new Error('APK not found');
      }
    } catch (error: any) {
      throw error;
    }
  }

  private addProjectFiles(zip: AdmZip, project: IRProject) {
    zip.addFile('build.gradle', Buffer.from(this.getProjectBuildGradle()));
    zip.addFile('settings.gradle', Buffer.from("include ':app'"));
    zip.addFile('app/build.gradle', Buffer.from(this.getAppBuildGradle()));
    zip.addFile('app/src/main/AndroidManifest.xml', Buffer.from('placeholder')); 
    
    const mainActivity = this.generateMainActivity(project);
    zip.addFile('app/src/main/java/com/example/convertedapp/MainActivity.kt', Buffer.from(mainActivity));
    
    project.pages.forEach(page => {
      this.componentCounter = 0;
      const screenCode = this.generateScreenCode(page);
      zip.addFile(`app/src/main/java/com/example/convertedapp/screens/${page.id}Screen.kt`, Buffer.from(screenCode));
    });
  }

  private getProjectBuildGradle(): string {
    return `buildscript { ext.kotlin_version = '1.6.10'; repositories { google(); mavenCentral() }; dependencies { classpath "com.android.tools.build:gradle:7.0.4"; classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:$kotlin_version" } }\nallprojects { repositories { google(); mavenCentral() } }`;
  }

  private getAppBuildGradle(): string {
    return `plugins { id 'com.android.application'; id 'kotlin-android'; id 'kotlin-kapt' }\nandroid { compileSdk 31; defaultConfig { applicationId "com.example.convertedapp"; minSdk 21; targetSdk 31; versionCode 1; versionName "1.0" }; buildFeatures { compose true }; composeOptions { kotlinCompilerExtensionVersion '1.1.1' } }\ndependencies { implementation "androidx.core:core-ktx:1.7.0"; implementation "androidx.compose.ui:ui:1.1.1"; implementation "androidx.compose.material:material:1.1.1"; implementation "androidx.navigation:navigation-compose:2.4.1" }`;
  }

  private generateMainActivity(project: IRProject): string {
    const uniquePages = Array.from(new Set(project.pages.map(p => p.id)));
    const navItems = uniquePages.map(id => `composable("${id}") { ${id}Screen(navController) }`).join('\n                ');
    return `package com.example.convertedapp\nimport android.os.Bundle\nimport androidx.activity.ComponentActivity\nimport androidx.activity.compose.setContent\nimport androidx.compose.foundation.layout.fillMaxSize\nimport androidx.compose.material.*\nimport androidx.compose.runtime.*\nimport androidx.compose.ui.Modifier\nimport androidx.navigation.compose.*\nimport com.example.convertedapp.screens.*\nclass MainActivity : ComponentActivity() {\n    override fun onCreate(savedInstanceState: Bundle?) {\n        super.onCreate(savedInstanceState)\n        setContent { MaterialTheme { Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colors.background) { AppNavigation() } } }\n    }\n}\n@Composable\nfun AppNavigation() {\n    val navController = rememberNavController()\n    NavHost(navController = navController, startDestination = "${project.initialPageId}") {\n        ${navItems}\n    }\n}\n`;
  }

  private generateScreenCode(page: IRPage): string {
    const states: string[] = [];
    const subFunctions: string[] = [];
    const mainCall = this.convertComponentToCompose(page.root, subFunctions, states);
    
    return `
package com.example.convertedapp.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavController

@Composable
fun ${page.id}Screen(navController: NavController) {
    ${states.join('\n    ')}
    
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        ${mainCall}
    }
}

${subFunctions.join('\n\n')}

private fun String?.toComposeColor(): Color {
    if (this == null || this == "undefined" || this == "") return Color.Unspecified
    return try {
        if (this.startsWith("#")) {
            val hex = this.substring(1)
            if (hex.length == 6) Color(android.graphics.Color.parseColor("#FF$hex"))
            else Color(android.graphics.Color.parseColor(this))
        } else Color.Unspecified
    } catch (e: Exception) { Color.Unspecified }
}
    `.trim();
  }

  private convertComponentToCompose(component: IRComponent, subFunctions: string[], states: string[]): string {
    const { type, props, children } = component;
    this.componentCounter++;

    const childrenCode = children.map(c => this.convertComponentToCompose(c, subFunctions, states)).join('\n        ');
    const modifier = `Modifier.padding(4.dp)`;
    const escape = (str: string) => str ? str.replace(/"/g, "\\\"").replace(/\$/g, "\\$") : "";

    switch (type) {
      case 'Text':
        return `Text(text = "${escape(props.text || '')}", fontSize = 16.sp, color = "${props.color || ''}".toComposeColor())`;
      
      case 'Button':
        return `Button(
            onClick = { /* Action */ }, 
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(8.dp)
        ) { 
            Text("${escape(props.text || 'Button')}", fontSize = 18.sp) 
        }`;
      
      case 'Link':
        return `TextButton(onClick = { navController.navigate("${escape(props.href || 'index')}") }) { 
            Text("${escape(props.text || 'Link')}", color = Color(0xFF6200EE)) 
        }`;
      
      case 'Input':
        const stateName = `state_${this.componentCounter}`;
        const isPassword = props.placeholder?.toLowerCase().includes('password') || props.text?.toLowerCase().includes('password');
        states.push(`var ${stateName} by remember { mutableStateOf("") }`);
        
        return `OutlinedTextField(
            value = ${stateName}, 
            onValueChange = { ${stateName} = it }, 
            label = { Text("${escape(props.placeholder || 'Enter text')}") }, 
            visualTransformation = ${isPassword ? 'PasswordVisualTransformation()' : 'VisualTransformation.None'},
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(8.dp)
        )`;
      
      case 'Container':
        const isCard = props.backgroundColor && props.backgroundColor !== 'transparent';
        if (isCard) {
            return `Card(elevation = 2.dp, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) { 
                Column(modifier = Modifier.padding(16.dp)) { ${childrenCode} } 
            }`;
        }
        return `Column(modifier = Modifier.fillMaxWidth()) { ${childrenCode} }`;
      
      default:
        return childrenCode;
    }
  }
}
