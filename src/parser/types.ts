export interface IRComponent {
  type: 'Container' | 'Text' | 'Button' | 'Input' | 'Image' | 'Link';
  props: {
    text?: string;
    color?: string;
    backgroundColor?: string;
    fontSize?: string;
    padding?: string;
    margin?: string;
    src?: string;
    placeholder?: string;
    width?: string;
    height?: string;
    href?: string; // For navigation
  };
  children: IRComponent[];
}

export interface IRPage {
  id: string; // e.g., "index", "about"
  title: string;
  root: IRComponent;
}

export interface IRProject {
  name: string;
  pages: IRPage[];
  initialPageId: string;
}
