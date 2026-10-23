# Display Hub — Guia de Compilação e Instalação no Windows 10 / 11

Este projeto foi concebido para ser um **software desktop nativo real para Windows 10 e Windows 11**, empacotado através do **Tauri 2**, com interface em **React + TypeScript + Tailwind CSS** e backend de controle de hardware em **Rust (Win32 CCD / GDI API)**.

---

## 1. Status da Arquitetura Atual

| Componente | Status Atual | Descrição |
| :--- | :--- | :--- |
| **Interface Visual (Apple Home Style)** | **100% Funcional** | Telas em cards, controles táteis de energia, mapa espacial interativo de disposição, seletor de resolução, Hz, rotação e perfis. |
| **Camada de Abstração (`DisplayService`)** | **100% Funcional** | Desacoplamento estrito entre a UI e o subsistema de vídeo, com adaptador duplo (`PreviewDisplayAdapter` e `TauriDisplayAdapter`). |
| **Backend Nativo Rust (`src-tauri`)** | **Estruturado & Pronto** | Arquivos `Cargo.toml`, `tauri.conf.json`, `main.rs` e `display_win32.rs` com chamadas às APIs `EnumDisplayDevicesW`, `EnumDisplaySettingsExW` e `ChangeDisplaySettingsExW`. |
| **Ambiente Web / Sandbox AI Studio** | **Modo de Simulação** | O ambiente web atual executa o frontend com `PreviewDisplayAdapter`. Todas as alterações são salvas em memória local, permitindo testar a experiência completa sem falsas afirmações de controle do Windows do navegador. |
| **Execução Desktop Real no Windows** | **Pronto para Compilar** | Ao clonar e executar no seu Windows, o Tauri 2 inicializa a janela com Webview2 nativo e liga o backend Rust ao Windows Display Driver. |

---

## 2. Pré-requisitos para Compilar no Windows

No seu computador com **Windows 10** ou **Windows 11**, instale os seguintes componentes:

1. **Node.js (versão 18 ou superior)**:
   - Baixe em: [nodejs.org](https://nodejs.org) ou instale via terminal:
     ```powershell
     winget install OpenJS.NodeJS.LTS
     ```

2. **Rust & Cargo**:
   - Baixe o instalador oficial `rustup-init.exe` em: [rustup.rs](https://rustup.rs)
   - Durante a instalação, selecione a opção padrão (MSVC toolchain).

3. **Visual Studio C++ Build Tools**:
   - Necessário para compilar crates com bindings C/Win32.
   - Instale através do Visual Studio Installer marcando a opção **"Desenvolvimento para desktop com C++"** (Desktop development with C++).
   - Ou via winget:
     ```powershell
     winget install Microsoft.VisualStudio.2022.BuildTools --override "--passive --add Microsoft.VisualStudio.Workload.VCTools"
     ```

4. **WebView2 Runtime** (já incluído nativamente no Windows 11 e na maioria dos Windows 10 atualizados).

---

## 3. Como Rodar em Modo de Desenvolvimento no Windows

Abra o terminal (PowerShell ou Windows Terminal) na raiz do projeto:

```powershell
# 1. Instalar as dependências do frontend React
npm install

# 2. Iniciar o Tauri 2 em modo de desenvolvimento desktop
npm run tauri dev
```
*(Nota: O script `npm run tauri` roda `cargo tauri dev`. Uma janela nativa de desktop Windows será aberta sem barra de navegador).*

---

## 4. Como Gerar o Instalador Executável (.msi ou .exe)

Para criar o pacote instalador de produção:

```powershell
npm run tauri build
```

O Tauri compilará o binário Rust otimizado com release mode e empacotará o aplicativo com o instalador do Windows. Os instaladores gerados ficarão localizados na pasta:

```
src-tauri\target\release\bundle\msi\Display Hub_0.1.0_x64_en-US.msi
src-tauri\target\release\bundle\nsis\Display Hub_0.1.0_x64-setup.exe
```

---

## 5. Estrutura de Código

- `src/types/display.ts`: Definições de tipos do sistema de telas, resoluções, frequências e perfis.
- `src/services/displayService.ts`: Ponto de entrada unificado com detecção automática do ambiente Tauri vs Web Preview.
- `src/services/previewDisplayAdapter.ts`: Adaptador de simulação transparente para desenvolvimento rápido de UI.
- `src/services/tauriDisplayAdapter.ts`: Adaptador que invoca os comandos nativos Rust através do IPC do Tauri 2.
- `src/services/profileService.ts`: Gerenciamento dos perfis (Trabalho, Jogos, Entretenimento e Personalizado).
- `src-tauri/src/main.rs`: Ponto de entrada do aplicativo nativo e registro dos comandos Tauri.
- `src-tauri/src/display_win32.rs`: Driver Win32 que manipula a API de displays do Windows.
- `src/components/`: Componentes visuais inspirados no design minimalista e refinado do Apple Home.
