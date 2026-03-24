import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { ParseNode } from '../types';

interface TreeVisualizerProps {
  data: ParseNode;
}

export const TreeVisualizer: React.FC<TreeVisualizerProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!data || !svgRef.current) return;

    const width = 800;
    const height = 600;
    const margin = { top: 40, right: 90, bottom: 50, left: 90 };

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const tree = d3.tree<ParseNode>().size([height - margin.top - margin.bottom, width - margin.left - margin.right]);

    const root = d3.hierarchy(data);
    const treeData = tree(root);

    // Links
    g.selectAll('.link')
      .data(treeData.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('fill', 'none')
      .attr('stroke', '#4f46e5')
      .attr('stroke-width', 2)
      .attr('d', d3.linkHorizontal<any, any>()
        .x(d => d.y)
        .y(d => d.x) as any
      );

    // Nodes
    const node = g.selectAll('.node')
      .data(treeData.descendants())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.y},${d.x})`);

    node.append('circle')
      .attr('r', 6)
      .attr('fill', '#6366f1');

    node.append('text')
      .attr('dy', '.35em')
      .attr('x', d => d.children ? -13 : 13)
      .attr('text-anchor', d => d.children ? 'end' : 'start')
      .attr('fill', '#f8fafc')
      .style('font-size', '12px')
      .style('font-family', 'Inter')
      .text(d => d.data.value ? `${d.data.name}: ${d.data.value}` : d.data.name);

  }, [data]);

  return (
    <div className="w-full h-[600px] bg-slate-900 rounded-xl border border-slate-800 overflow-auto">
      <svg ref={svgRef} width="1000" height="600" />
    </div>
  );
};
