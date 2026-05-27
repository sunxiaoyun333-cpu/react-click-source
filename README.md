# react-click-source

Alt-click any React element in development and see where it came from: file name, full path, line number, component name, and a small code preview.

在开发环境中按住 Alt 点击 React 页面元素，即可看到它来自哪个文件、哪一行、哪个组件，以及对应代码片段。

## Features / 功能

- Development-only Vite plugin. No production runtime cost.
- Automatically injects `data-source-loc` into JSX elements during Vite transform.
- Shows a clean white popup near the clicked element.
- Keeps the popup inside the viewport.
- Highlights the clicked element with a blue outline.
- Supports close button, outside click, and `ESC`.
- Copies the full file path with one click.

- 仅开发环境生效，不影响生产环境性能。
- Vite 编译阶段自动为 JSX 元素注入 `data-source-loc`。
- 在点击位置附近显示简洁的白色信息卡片。
- 弹窗自动避免超出屏幕边缘。
- 被点击元素会显示蓝色边框高亮。
- 支持关闭按钮、点击外部关闭、按 `ESC` 关闭。
- 支持一键复制完整文件路径。

## Installation / 安装

```bash
npm install react-click-source --save-dev
```

## Usage / 使用方法

### 1. Configure Vite / 配置 Vite

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { reactClickSource } from 'react-click-source';

export default defineConfig({
  plugins: [
    react(),
    reactClickSource()
  ]
});
```

### 2. Add the Runtime Component / 添加运行时组件

```jsx
import { SourceLocator } from 'react-click-source';

function App() {
  return (
    <>
      <SourceLocator />
      <YourApp />
    </>
  );
}
```

## How It Works / 工作原理

### Build Time / 编译阶段

`reactClickSource()` is a Vite plugin. In development mode, it parses JSX with Babel and adds a hidden `data-source-loc` attribute to JSX elements. The value is JSON and includes:

- `fileName`
- `filePath`
- `line`
- `column`
- `componentName`
- `codePreview`

`reactClickSource()` 是一个 Vite 插件。开发模式下，它会使用 Babel 解析 JSX，并为 JSX 元素注入隐藏的 `data-source-loc` 属性。属性值是 JSON，包含文件名、路径、行列号、组件名和代码预览。

### Runtime / 运行阶段

`<SourceLocator />` listens for global `Alt + Click`. When the clicked element or one of its parents has `data-source-loc`, it opens a white popup showing the source information.

`<SourceLocator />` 会监听全局 `Alt + Click`。当被点击元素或它的父元素带有 `data-source-loc` 时，就会弹出白色卡片展示源码位置信息。

## Notes / 注意事项

- This package is intended for Vite React projects.
- It only transforms `.jsx` and `.tsx` files.
- Files inside `node_modules` are ignored.
- Production builds are automatically disabled when `NODE_ENV` is `production`.
- No UI library is required. The popup uses inline styles.
- React 17 and React 18 are supported through peer dependencies.

- 这个包主要面向 Vite React 项目。
- 默认只处理 `.jsx` 和 `.tsx` 文件。
- 会自动排除 `node_modules`。
- 当 `NODE_ENV` 为 `production` 时会自动关闭。
- 不依赖任何 UI 库，弹窗样式全部为内联样式。
- 通过 peer dependencies 兼容 React 17 和 React 18。

## License / 许可证

MIT
