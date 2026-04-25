export interface IRComponent {
    type: 'Container' | 'Text' | 'Button' | 'Input' | 'Image';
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
    };
    children: IRComponent[];
}
export interface IRProject {
    name: string;
    root: IRComponent;
}
//# sourceMappingURL=types.d.ts.map