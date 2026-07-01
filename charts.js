/**
 * Custom SVG Dashboard Visualizations
 * Draws weekly trend area curves and categoric donut segment maps.
 */
export class ProductivityCharts {
    constructor(lineSvgId, donutSvgId) {
        this.lineSvg = document.getElementById(lineSvgId);
        this.donutSvg = document.getElementById(donutSvgId);
    }

    render(tasks) {
        this.renderWeeklyTrend(tasks);
        this.renderCategoryBreakdown(tasks);
    }

    renderWeeklyTrend(tasks) {
        if (!this.lineSvg) return;
        this.lineSvg.innerHTML = '';

        const days = [];
        const completionCounts = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        // Get past 7 days of history
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toDateString();
            days.push(dayNames[d.getDay()]);

            const count = tasks.filter(t => t.completed && t.completedDate && new Date(t.completedDate).toDateString() === dateStr).length;
            completionCounts.push(count);
        }

        const width = this.lineSvg.clientWidth || 320;
        const height = this.lineSvg.clientHeight || 150;
        const padding = 25;
        const maxVal = Math.max(...completionCounts, 3); // Minimum scale floor

        const getX = (idx) => padding + (idx / 6) * (width - 2 * padding);
        const getY = (val) => height - padding - (val / maxVal) * (height - 2 * padding);

        const svgNS = "http://www.w3.org/2000/svg";

        // Setup definitions (Gradients)
        const defs = document.createElementNS(svgNS, "defs");
        
        // Fill Area Gradient
        const grad = document.createElementNS(svgNS, "linearGradient");
        grad.setAttribute("id", "chartGrad");
        grad.setAttribute("x1", "0");
        grad.setAttribute("y1", "0");
        grad.setAttribute("x2", "0");
        grad.setAttribute("y2", "1");
        
        const stop1 = document.createElementNS(svgNS, "stop");
        stop1.setAttribute("offset", "0%");
        stop1.setAttribute("stop-color", "#6366f1");
        stop1.setAttribute("stop-opacity", "0.4");
        
        const stop2 = document.createElementNS(svgNS, "stop");
        stop2.setAttribute("offset", "100%");
        stop2.setAttribute("stop-color", "#8b5cf6");
        stop2.setAttribute("stop-opacity", "0.0");
        
        grad.appendChild(stop1);
        grad.appendChild(stop2);
        defs.appendChild(grad);

        // Path Outline Gradient
        const strokeGrad = document.createElementNS(svgNS, "linearGradient");
        strokeGrad.setAttribute("id", "chartLineGrad");
        strokeGrad.setAttribute("x1", "0");
        strokeGrad.setAttribute("y1", "0");
        strokeGrad.setAttribute("x2", "1");
        strokeGrad.setAttribute("y2", "0");

        const st1 = document.createElementNS(svgNS, "stop");
        st1.setAttribute("offset", "0%");
        st1.setAttribute("stop-color", "#6366f1");
        const st2 = document.createElementNS(svgNS, "stop");
        st2.setAttribute("offset", "100%");
        st2.setAttribute("stop-color", "#ec4899");

        strokeGrad.appendChild(st1);
        strokeGrad.appendChild(st2);
        defs.appendChild(strokeGrad);
        this.lineSvg.appendChild(defs);

        // Gridlines
        for (let i = 0; i <= 3; i++) {
            const val = (maxVal / 3) * i;
            const y = getY(val);
            const line = document.createElementNS(svgNS, "line");
            line.setAttribute("x1", padding);
            line.setAttribute("y1", y);
            line.setAttribute("x2", width - padding);
            line.setAttribute("y2", y);
            line.setAttribute("stroke", "rgba(255, 255, 255, 0.05)");
            line.setAttribute("stroke-dasharray", "4,4");
            this.lineSvg.appendChild(line);
        }

        const points = completionCounts.map((val, idx) => ({ x: getX(idx), y: getY(val) }));

        // Drawing glowing under-curve area path
        if (points.length > 0) {
            let fillD = `M ${points[0].x} ${height - padding} L ${points[0].x} ${points[0].y}`;
            for (let i = 0; i < points.length - 1; i++) {
                const p0 = points[i];
                const p1 = points[i + 1];
                const cpX1 = p0.x + (p1.x - p0.x) / 2;
                const cpY1 = p0.y;
                const cpX2 = p0.x + (p1.x - p0.x) / 2;
                const cpY2 = p1.y;
                fillD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
            }
            fillD += ` L ${points[points.length - 1].x} ${height - padding} Z`;

            const fillPath = document.createElementNS(svgNS, "path");
            fillPath.setAttribute("d", fillD);
            fillPath.setAttribute("fill", "url(#chartGrad)");
            this.lineSvg.appendChild(fillPath);
        }

        // Drawing bezier contour line
        if (points.length > 0) {
            let lineD = `M ${points[0].x} ${points[0].y}`;
            for (let i = 0; i < points.length - 1; i++) {
                const p0 = points[i];
                const p1 = points[i + 1];
                const cpX1 = p0.x + (p1.x - p0.x) / 2;
                const cpY1 = p0.y;
                const cpX2 = p0.x + (p1.x - p0.x) / 2;
                const cpY2 = p1.y;
                lineD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
            }

            const linePath = document.createElementNS(svgNS, "path");
            linePath.setAttribute("d", lineD);
            linePath.setAttribute("fill", "none");
            linePath.setAttribute("stroke", "url(#chartLineGrad)");
            linePath.setAttribute("stroke-width", "3");
            linePath.setAttribute("stroke-linecap", "round");
            this.lineSvg.appendChild(linePath);
        }

        // Labels & Dots
        points.forEach((pt, idx) => {
            // Node anchor
            const dot = document.createElementNS(svgNS, "circle");
            dot.setAttribute("cx", pt.x);
            dot.setAttribute("cy", pt.y);
            dot.setAttribute("r", "4.5");
            dot.setAttribute("fill", "#ffffff");
            dot.setAttribute("stroke", "#8b5cf6");
            dot.setAttribute("stroke-width", "2.5");
            this.lineSvg.appendChild(dot);

            // Weekday text
            const label = document.createElementNS(svgNS, "text");
            label.setAttribute("x", pt.x);
            label.setAttribute("y", height - 4);
            label.setAttribute("text-anchor", "middle");
            label.setAttribute("fill", "rgba(255, 255, 255, 0.35)");
            label.setAttribute("font-size", "10");
            label.setAttribute("font-family", "'Inter', sans-serif");
            label.textContent = days[idx];
            this.lineSvg.appendChild(label);

            // Value text overlay
            const valLabel = document.createElementNS(svgNS, "text");
            valLabel.setAttribute("x", pt.x);
            valLabel.setAttribute("y", pt.y - 9);
            valLabel.setAttribute("text-anchor", "middle");
            valLabel.setAttribute("fill", "#ffffff");
            valLabel.setAttribute("font-size", "9.5");
            valLabel.setAttribute("font-weight", "bold");
            valLabel.setAttribute("font-family", "'Inter', sans-serif");
            valLabel.textContent = completionCounts[idx];
            valLabel.setAttribute("style", "opacity: 0.6; pointer-events: none;");
            this.lineSvg.appendChild(valLabel);
        });
    }

    renderCategoryBreakdown(tasks) {
        if (!this.donutSvg) return;
        this.donutSvg.innerHTML = '';

        const catData = {};
        let totalCompleted = 0;

        tasks.forEach(t => {
            if (t.completed) {
                const cat = t.category || 'Other';
                catData[cat] = (catData[cat] || 0) + 1;
                totalCompleted++;
            }
        });

        if (totalCompleted === 0) {
            catData['No Data'] = 1;
        }

        const categories = Object.keys(catData);
        const values = Object.values(catData);
        const catColors = {
            'Work': '#6366f1',
            'Personal': '#ec4899',
            'Shopping': '#10b981',
            'Wellness': '#f59e0b',
            'Other': '#8b5cf6',
            'No Data': 'rgba(255, 255, 255, 0.07)'
        };

        const width = this.donutSvg.clientWidth || 150;
        const height = this.donutSvg.clientHeight || 150;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.35;
        const strokeWidth = 14;
        const circumference = 2 * Math.PI * radius;

        const svgNS = "http://www.w3.org/2000/svg";
        let currentPercentOffset = 0;
        const sumValues = values.reduce((sum, v) => sum + v, 0);

        categories.forEach((cat) => {
            const val = catData[cat];
            const pct = val / sumValues;
            const dashArray = `${circumference} ${circumference}`;
            const dashOffset = circumference - (pct * circumference);

            const segment = document.createElementNS(svgNS, "circle");
            segment.setAttribute("cx", centerX);
            segment.setAttribute("cy", centerY);
            segment.setAttribute("r", radius);
            segment.setAttribute("fill", "transparent");
            segment.setAttribute("stroke", catColors[cat] || '#8b5cf6');
            segment.setAttribute("stroke-width", strokeWidth);
            segment.setAttribute("stroke-dasharray", dashArray);
            segment.setAttribute("stroke-dashoffset", dashOffset);
            segment.setAttribute("transform", `rotate(${(currentPercentOffset * 360) - 90} ${centerX} ${centerY})`);
            segment.setAttribute("style", "transition: stroke-dashoffset 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);");

            const hoverTitle = document.createElementNS(svgNS, "title");
            hoverTitle.textContent = `${cat}: ${val} completed`;
            segment.appendChild(hoverTitle);

            this.donutSvg.appendChild(segment);
            currentPercentOffset += pct;
        });

        // Central count display
        const textCount = document.createElementNS(svgNS, "text");
        textCount.setAttribute("x", centerX);
        textCount.setAttribute("y", centerY + 4);
        textCount.setAttribute("text-anchor", "middle");
        textCount.setAttribute("fill", "#ffffff");
        textCount.setAttribute("font-size", "14");
        textCount.setAttribute("font-weight", "800");
        textCount.setAttribute("font-family", "'Inter', sans-serif");
        textCount.textContent = totalCompleted;
        this.donutSvg.appendChild(textCount);

        const subTextLabel = document.createElementNS(svgNS, "text");
        subTextLabel.setAttribute("x", centerX);
        subTextLabel.setAttribute("y", centerY + 16);
        subTextLabel.setAttribute("text-anchor", "middle");
        subTextLabel.setAttribute("fill", "rgba(255, 255, 255, 0.4)");
        subTextLabel.setAttribute("font-size", "9");
        subTextLabel.setAttribute("font-family", "'Inter', sans-serif");
        subTextLabel.textContent = "Tasks Done";
        this.donutSvg.appendChild(subTextLabel);
    }
}
