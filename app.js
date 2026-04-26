// 薪酬管理系统主JS
(function() {
    'use strict';

    // 数据存储
    const STORAGE_KEY_EMPLOYEES = 'salary_system_employees';
    const STORAGE_KEY_SALARY_RECORDS = 'salary_system_records';

    // 税率配置
    const TAX_THRESHOLD = 5000; // 个税起征点
    const TAX_RATE = 0.03; // 税率3%

    // 社保比例（按基本工资的比例计算）
    const SOCIAL_INSURANCE_RATE = 0.105; // 10.5% （养老8% + 医疗2% + 失业0.5%）

    // 薪资项定义
    const SALARY_ITEMS = [
        { id: 'baseSalary', name: '基本工资', type: 'income', editable: false, note: '员工基本工资' },
        { id: 'performance', name: '绩效奖金', type: 'income', editable: true, note: '可自定义' },
        { id: 'allowance', name: '津贴', type: 'income', editable: true, note: '可自定义' },
        { id: 'socialInsurance', name: '社保扣款', type: 'deduction', editable: false, note: '按基本工资的10.5%自动计算' },
        { id: 'incomeTax', name: '个人所得税', type: 'deduction', editable: false, note: '起征点5000，税率3%' }
    ];

    // 演示数据
    const DEMO_EMPLOYEES = [
        { id: 'E001', name: '张三', department: '技术部', baseSalary: 15000, joinDate: '2023-03-15' },
        { id: 'E002', name: '李四', department: '技术部', baseSalary: 12000, joinDate: '2023-05-20' },
        { id: 'E003', name: '王五', department: '市场部', baseSalary: 10000, joinDate: '2022-08-10' },
        { id: 'E004', name: '赵六', department: '市场部', baseSalary: 9000, joinDate: '2024-01-05' },
        { id: 'E005', name: '钱七', department: '财务部', baseSalary: 11000, joinDate: '2021-11-22' },
        { id: 'E006', name: '孙八', department: '人事部', baseSalary: 8000, joinDate: '2023-07-01' },
        { id: 'E007', name: '周九', department: '运营部', baseSalary: 9500, joinDate: '2024-02-14' },
        { id: 'E008', name: '吴十', department: '技术部', baseSalary: 18000, joinDate: '2020-06-30' }
    ];

    // 全局变量
    let employees = [];
    let salaryRecords = {}; // key: month_employeeId, value: 薪资记录
    let currentMonth = '2026-04';
    let selectedEmployeeForSalary = null;

    // DOM元素
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const employeeTableBody = document.getElementById('employee-table-body');
    const employeeSearch = document.getElementById('employee-search');
    const addEmployeeBtn = document.getElementById('add-employee-btn');
    const employeeModal = document.getElementById('employee-modal');
    const closeEmployeeModal = document.getElementById('close-employee-modal');
    const cancelEmployeeBtn = document.getElementById('cancel-employee-btn');
    const employeeForm = document.getElementById('employee-form');
    const modalTitle = document.getElementById('modal-title');
    const currentDateEl = document.getElementById('current-date');
    const monthSelect = document.getElementById('month-select');
    const salaryEmployeeSelect = document.getElementById('salary-employee');
    const salaryItemsContainer = document.getElementById('salary-items-container');
    const grossSalaryEl = document.getElementById('gross-salary');
    const deductionTotalEl = document.getElementById('deduction-total');
    const netSalaryEl = document.getElementById('net-salary');
    const saveSalaryBtn = document.getElementById('save-salary-btn');
    const slipEmployeeSelect = document.getElementById('slip-employee-select');
    const viewSlipBtn = document.getElementById('view-slip-btn');
    const exportSlipBtn = document.getElementById('export-slip-btn');
    const slipContainer = document.getElementById('slip-container');
    const exportReportBtn = document.getElementById('export-report-btn');

    // 批量操作DOM元素
    const exportEmployeeTemplateBtn = document.getElementById('export-employee-template-btn');
    const exportEmployeesBtn = document.getElementById('export-employees-btn');
    const importEmployeesFile = document.getElementById('import-employees-file');
    const exportSalaryTemplateBtn = document.getElementById('export-salary-template-btn');
    const exportSalariesBtn = document.getElementById('export-salaries-btn');
    const importSalariesFile = document.getElementById('import-salaries-file');

    // 初始化
    function init() {
        loadData();
        renderCurrentDate();
        setupEventListeners();
        renderAll();
    }

    // 加载数据
    function loadData() {
        // 从localStorage加载员工数据
        const storedEmployees = localStorage.getItem(STORAGE_KEY_EMPLOYEES);
        if (storedEmployees) {
            employees = JSON.parse(storedEmployees);
        } else {
            // 如果没有数据，使用演示数据
            employees = JSON.parse(JSON.stringify(DEMO_EMPLOYEES));
            saveEmployees();
            generateDemoSalaryRecords();
        }

        // 从localStorage加载薪资记录
        const storedRecords = localStorage.getItem(STORAGE_KEY_SALARY_RECORDS);
        if (storedRecords) {
            salaryRecords = JSON.parse(storedRecords);
        }
    }

    // 保存员工数据
    function saveEmployees() {
        localStorage.setItem(STORAGE_KEY_EMPLOYEES, JSON.stringify(employees));
    }

    // 保存薪资记录
    function saveSalaryRecords() {
        localStorage.setItem(STORAGE_KEY_SALARY_RECORDS, JSON.stringify(salaryRecords));
    }

    // 生成演示薪资记录
    function generateDemoSalaryRecords() {
        employees.forEach(emp => {
            const recordKey = `${currentMonth}_${emp.id}`;
            if (!salaryRecords[recordKey]) {
                const baseSalary = emp.baseSalary;
                const performance = Math.round(baseSalary * (0.1 + Math.random() * 0.2));
                const allowance = Math.round(500 + Math.random() * 1000);
                const socialInsurance = calculateSocialInsurance(baseSalary);
                const taxableIncome = calculateTaxableIncome(baseSalary, performance, allowance, socialInsurance);
                const incomeTax = calculateIncomeTax(taxableIncome);

                salaryRecords[recordKey] = {
                    employeeId: emp.id,
                    month: currentMonth,
                    baseSalary: baseSalary,
                    performance: performance,
                    allowance: allowance,
                    socialInsurance: socialInsurance,
                    incomeTax: incomeTax
                };
            }
        });
        saveSalaryRecords();
    }

    // 计算社保
    function calculateSocialInsurance(baseSalary) {
        return Math.round(baseSalary * SOCIAL_INSURANCE_RATE);
    }

    // 计算应纳税所得额
    function calculateTaxableIncome(base, performance, allowance, socialInsurance) {
        const totalIncome = base + performance + allowance;
        return totalIncome - socialInsurance;
    }

    // 计算个税
    function calculateIncomeTax(taxableIncome) {
        if (taxableIncome <= TAX_THRESHOLD) {
            return 0;
        }
        const taxBase = taxableIncome - TAX_THRESHOLD;
        return Math.round(taxBase * TAX_RATE * 100) / 100;
    }

    // 计算实发工资
    function calculateNetSalary(record) {
        const totalIncome = record.baseSalary + record.performance + record.allowance;
        const totalDeduction = record.socialInsurance + record.incomeTax;
        return {
            gross: totalIncome,
            deduction: totalDeduction,
            net: totalIncome - totalDeduction
        };
    }

    // 渲染当前日期
    function renderCurrentDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });
        currentDateEl.textContent = dateStr;
    }

    // 设置事件监听
    function setupEventListeners() {
        // 导航切换
        navBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const tab = this.dataset.tab;
                switchTab(tab);
            });
        });

        // 员工搜索
        employeeSearch.addEventListener('input', renderEmployeeTable);

        // 添加员工按钮
        addEmployeeBtn.addEventListener('click', function() {
            openEmployeeModal();
        });

        // 关闭模态框
        closeEmployeeModal.addEventListener('click', closeEmployeeModalFunc);
        cancelEmployeeBtn.addEventListener('click', closeEmployeeModalFunc);

        // 点击模态框外部关闭
        employeeModal.addEventListener('click', function(e) {
            if (e.target === employeeModal) {
                closeEmployeeModalFunc();
            }
        });

        // 员工表单提交
        employeeForm.addEventListener('submit', handleEmployeeSubmit);

        // 月份选择
        monthSelect.addEventListener('change', function() {
            currentMonth = this.value;
            renderAll();
        });

        // 薪资计算-员工选择
        salaryEmployeeSelect.addEventListener('change', function() {
            const empId = this.value;
            if (empId) {
                selectedEmployeeForSalary = employees.find(e => e.id === empId);
                renderSalaryItems();
            } else {
                selectedEmployeeForSalary = null;
                salaryItemsContainer.innerHTML = '';
                clearSalarySummary();
            }
        });

        // 保存薪资记录
        saveSalaryBtn.addEventListener('click', saveSalaryRecord);

        // 工资条-查看
        viewSlipBtn.addEventListener('click', viewPayslip);

        // 工资条-导出
        exportSlipBtn.addEventListener('click', exportPayslip);

        // 导出报表
        exportReportBtn.addEventListener('click', exportReport);

        // 员工管理批量操作
        exportEmployeeTemplateBtn.addEventListener('click', exportEmployeeTemplate);
        exportEmployeesBtn.addEventListener('click', exportEmployees);
        importEmployeesFile.addEventListener('change', importEmployees);

        // 薪资管理批量操作
        exportSalaryTemplateBtn.addEventListener('click', exportSalaryTemplate);
        exportSalariesBtn.addEventListener('click', exportSalaries);
        importSalariesFile.addEventListener('change', importSalaries);
    }

    // 切换标签
    function switchTab(tabName) {
        navBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        tabContents.forEach(content => {
            content.classList.toggle('active', content.id === tabName);
        });
    }

    // 渲染所有内容
    function renderAll() {
        renderEmployeeTable();
        renderEmployeeSelects();
        renderReports();
    }

    // 渲染员工表格
    function renderEmployeeTable() {
        const searchTerm = employeeSearch.value.toLowerCase();
        const filteredEmployees = employees.filter(emp => {
            return emp.name.toLowerCase().includes(searchTerm) ||
                   emp.department.toLowerCase().includes(searchTerm);
        });

        employeeTableBody.innerHTML = '';

        if (filteredEmployees.length === 0) {
            employeeTableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: #999; padding: 40px;">
                        暂无员工数据
                    </td>
                </tr>
            `;
            return;
        }

        filteredEmployees.forEach(emp => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${emp.id}</td>
                <td>${emp.name}</td>
                <td>${emp.department}</td>
                <td>¥${formatNumber(emp.baseSalary)}</td>
                <td>${formatDate(emp.joinDate)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="window.editEmployee('${emp.id}')">编辑</button>
                    <button class="btn btn-danger btn-sm" onclick="window.deleteEmployee('${emp.id}')">删除</button>
                </td>
            `;
            employeeTableBody.appendChild(tr);
        });
    }

    // 渲染员工下拉选择
    function renderEmployeeSelects() {
        // 薪资计算的员工选择
        let options = '<option value="">-- 请选择员工 --</option>';
        employees.forEach(emp => {
            options += `<option value="${emp.id}">${emp.id} - ${emp.name} (${emp.department})</option>`;
        });
        salaryEmployeeSelect.innerHTML = options;

        // 工资条的员工选择
        options = '<option value="">-- 选择员工 --</option>';
        employees.forEach(emp => {
            options += `<option value="${emp.id}">${emp.name}</option>`;
        });
        slipEmployeeSelect.innerHTML = options;
    }

    // 打开员工编辑模态框
    function openEmployeeModal(employee = null) {
        modalTitle.textContent = employee ? '编辑员工' : '添加员工';
        document.getElementById('employee-id').value = employee ? employee.id : '';
        document.getElementById('employee-name').value = employee ? employee.name : '';
        document.getElementById('employee-dept').value = employee ? employee.department : '';
        document.getElementById('employee-base-salary').value = employee ? employee.baseSalary : '';
        document.getElementById('employee-join-date').value = employee ? employee.joinDate : '';
        employeeModal.classList.add('show');
    }

    // 关闭员工模态框
    function closeEmployeeModalFunc() {
        employeeModal.classList.remove('show');
        employeeForm.reset();
    }

    // 处理员工表单提交
    function handleEmployeeSubmit(e) {
        e.preventDefault();

        const id = document.getElementById('employee-id').value;
        const name = document.getElementById('employee-name').value.trim();
        const department = document.getElementById('employee-dept').value;
        const baseSalary = parseFloat(document.getElementById('employee-base-salary').value);
        const joinDate = document.getElementById('employee-join-date').value;

        if (!name || !department || !baseSalary || !joinDate) {
            alert('请填写所有必填项');
            return;
        }

        if (id) {
            // 编辑现有员工
            const index = employees.findIndex(e => e.id === id);
            if (index !== -1) {
                employees[index] = {
                    ...employees[index],
                    name,
                    department,
                    baseSalary,
                    joinDate
                };
            }
        } else {
            // 添加新员工
            const newId = 'E' + String(employees.length + 1).padStart(3, '0');
            employees.push({
                id: newId,
                name,
                department,
                baseSalary,
                joinDate
            });
        }

        saveEmployees();
        closeEmployeeModalFunc();
        renderAll();
    }

    // 编辑员工（暴露到全局）
    window.editEmployee = function(id) {
        const emp = employees.find(e => e.id === id);
        if (emp) {
            openEmployeeModal(emp);
        }
    };

    // 删除员工（暴露到全局）
    window.deleteEmployee = function(id) {
        const emp = employees.find(e => e.id === id);
        if (emp && confirm(`确定要删除员工 ${emp.name} 吗？此操作不可撤销。`)) {
            employees = employees.filter(e => e.id !== id);
            // 同时删除该员工的薪资记录
            const keysToDelete = Object.keys(salaryRecords).filter(key => {
                return key.endsWith('_' + id);
            });
            keysToDelete.forEach(key => {
                delete salaryRecords[key];
            });
            saveEmployees();
            saveSalaryRecords();
            renderAll();
        }
    };

    // 渲染薪资项
    function renderSalaryItems() {
        if (!selectedEmployeeForSalary) return;

        const recordKey = `${currentMonth}_${selectedEmployeeForSalary.id}`;
        let record = salaryRecords[recordKey];

        // 如果没有该月的记录，创建默认记录
        if (!record) {
            const baseSalary = selectedEmployeeForSalary.baseSalary;
            const socialInsurance = calculateSocialInsurance(baseSalary);
            const taxableIncome = calculateTaxableIncome(baseSalary, 0, 0, socialInsurance);
            const incomeTax = calculateIncomeTax(taxableIncome);

            record = {
                employeeId: selectedEmployeeForSalary.id,
                month: currentMonth,
                baseSalary: baseSalary,
                performance: 0,
                allowance: 0,
                socialInsurance: socialInsurance,
                incomeTax: incomeTax
            };
        }

        salaryItemsContainer.innerHTML = '';

        SALARY_ITEMS.forEach(item => {
            const value = record[item.id] || 0;
            const div = document.createElement('div');
            div.className = `salary-item ${item.type}`;
            
            const inputAttr = item.editable ? '' : 'readonly';
            const inputClass = item.editable ? 'editable' : 'readonly';
            
            div.innerHTML = `
                <label for="salary-${item.id}">${item.name}</label>
                <input type="number" id="salary-${item.id}" class="${inputClass}" 
                       value="${value}" ${inputAttr} min="0" step="100"
                       data-item-id="${item.id}">
                ${item.note ? `<div class="note">${item.note}</div>` : ''}
            `;
            salaryItemsContainer.appendChild(div);
        });

        // 添加输入事件监听
        const inputs = salaryItemsContainer.querySelectorAll('input[data-item-id]');
        inputs.forEach(input => {
            input.addEventListener('input', function() {
                const itemId = this.dataset.itemId;
                const item = SALARY_ITEMS.find(i => i.id === itemId);
                
                if (item && item.editable) {
                    updateSalaryCalculation();
                }
            });
        });

        updateSalarySummary(record);
    }

    // 更新薪资计算
    function updateSalaryCalculation() {
        if (!selectedEmployeeForSalary) return;

        const baseSalary = selectedEmployeeForSalary.baseSalary;
        const performance = parseFloat(document.getElementById('salary-performance').value) || 0;
        const allowance = parseFloat(document.getElementById('salary-allowance').value) || 0;

        // 自动计算社保和个税
        const socialInsurance = calculateSocialInsurance(baseSalary);
        const taxableIncome = calculateTaxableIncome(baseSalary, performance, allowance, socialInsurance);
        const incomeTax = calculateIncomeTax(taxableIncome);

        // 更新显示
        document.getElementById('salary-socialInsurance').value = socialInsurance;
        document.getElementById('salary-incomeTax').value = incomeTax;

        const record = {
            baseSalary,
            performance,
            allowance,
            socialInsurance,
            incomeTax
        };

        updateSalarySummary(record);
    }

    // 更新薪资汇总
    function updateSalarySummary(record) {
        const { gross, deduction, net } = calculateNetSalary(record);
        grossSalaryEl.textContent = `¥${formatNumber(gross)}`;
        deductionTotalEl.textContent = `¥${formatNumber(deduction)}`;
        netSalaryEl.textContent = `¥${formatNumber(net)}`;
    }

    // 清除薪资汇总
    function clearSalarySummary() {
        grossSalaryEl.textContent = '¥0.00';
        deductionTotalEl.textContent = '¥0.00';
        netSalaryEl.textContent = '¥0.00';
    }

    // 保存薪资记录
    function saveSalaryRecord() {
        if (!selectedEmployeeForSalary) {
            alert('请先选择员工');
            return;
        }

        const baseSalary = selectedEmployeeForSalary.baseSalary;
        const performance = parseFloat(document.getElementById('salary-performance').value) || 0;
        const allowance = parseFloat(document.getElementById('salary-allowance').value) || 0;
        const socialInsurance = parseFloat(document.getElementById('salary-socialInsurance').value) || 0;
        const incomeTax = parseFloat(document.getElementById('salary-incomeTax').value) || 0;

        const recordKey = `${currentMonth}_${selectedEmployeeForSalary.id}`;
        salaryRecords[recordKey] = {
            employeeId: selectedEmployeeForSalary.id,
            month: currentMonth,
            baseSalary,
            performance,
            allowance,
            socialInsurance,
            incomeTax
        };

        saveSalaryRecords();
        alert('薪资记录已保存');
        renderReports();
    }

    // 查看工资条
    function viewPayslip() {
        const empId = slipEmployeeSelect.value;
        if (!empId) {
            alert('请选择员工');
            return;
        }

        const emp = employees.find(e => e.id === empId);
        if (!emp) {
            alert('员工不存在');
            return;
        }

        const recordKey = `${currentMonth}_${empId}`;
        const record = salaryRecords[recordKey];

        if (!record) {
            alert('该员工本月暂无薪资记录，请先在"薪资计算"中保存记录');
            return;
        }

        const { gross, deduction, net } = calculateNetSalary(record);

        slipContainer.innerHTML = `
            <div class="payslip" id="payslip-content">
                <div class="payslip-header">
                    <h3>工资条</h3>
                    <p>${currentMonth.replace('-', '年')}月</p>
                </div>
                <div class="payslip-info">
                    <div class="payslip-info-item">
                        <span class="label">员工编号：</span>
                        <span class="value">${emp.id}</span>
                    </div>
                    <div class="payslip-info-item">
                        <span class="label">姓名：</span>
                        <span class="value">${emp.name}</span>
                    </div>
                    <div class="payslip-info-item">
                        <span class="label">部门：</span>
                        <span class="value">${emp.department}</span>
                    </div>
                    <div class="payslip-info-item">
                        <span class="label">入职日期：</span>
                        <span class="value">${formatDate(emp.joinDate)}</span>
                    </div>
                </div>
                <div class="payslip-details">
                    <div class="payslip-section">收入项</div>
                    <div class="payslip-row income">
                        <span class="label">基本工资</span>
                        <span class="value">+¥${formatNumber(record.baseSalary)}</span>
                    </div>
                    <div class="payslip-row income">
                        <span class="label">绩效奖金</span>
                        <span class="value">+¥${formatNumber(record.performance)}</span>
                    </div>
                    <div class="payslip-row income">
                        <span class="label">津贴</span>
                        <span class="value">+¥${formatNumber(record.allowance)}</span>
                    </div>
                    <div class="payslip-row total">
                        <span class="label">应发工资</span>
                        <span class="value">¥${formatNumber(gross)}</span>
                    </div>
                    
                    <div class="payslip-section">扣款项</div>
                    <div class="payslip-row deduction">
                        <span class="label">社保扣款</span>
                        <span class="value">-¥${formatNumber(record.socialInsurance)}</span>
                    </div>
                    <div class="payslip-row deduction">
                        <span class="label">个人所得税</span>
                        <span class="value">-¥${formatNumber(record.incomeTax)}</span>
                    </div>
                    <div class="payslip-row total">
                        <span class="label">扣款合计</span>
                        <span class="value">¥${formatNumber(deduction)}</span>
                    </div>
                    
                    <div class="payslip-row net-pay">
                        <span>实发工资</span>
                        <span>¥${formatNumber(net)}</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 导出工资条
    function exportPayslip() {
        const empId = slipEmployeeSelect.value;
        if (!empId) {
            alert('请先选择员工并查看工资条');
            return;
        }

        const payslipContent = document.getElementById('payslip-content');
        if (!payslipContent) {
            alert('请先点击"查看"按钮生成工资条');
            return;
        }

        const emp = employees.find(e => e.id === empId);
        
        // 生成HTML格式的工资条用于导出
        const payslipHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${emp.name}-${currentMonth}工资条</title>
    <style>
        body { font-family: Microsoft YaHei, sans-serif; padding: 20px; }
        .payslip { border: 2px solid #667eea; border-radius: 12px; max-width: 600px; margin: 0 auto; overflow: hidden; }
        .payslip-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-align: center; padding: 25px; }
        .payslip-header h3 { font-size: 24px; margin: 0 0 10px; }
        .payslip-header p { font-size: 14px; opacity: 0.9; margin: 0; }
        .payslip-info { background: #f9fafc; padding: 20px 25px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; border-bottom: 1px solid #ddd; }
        .payslip-info-item { display: flex; }
        .payslip-info-item .label { color: #666; margin-right: 8px; }
        .payslip-info-item .value { font-weight: 500; }
        .payslip-details { padding: 25px; }
        .payslip-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
        .payslip-row.total { font-weight: 600; font-size: 16px; border-bottom: none; padding-top: 15px; margin-top: 10px; }
        .payslip-row.net-pay { background: #52c41a; color: white; margin: 0 -25px; padding: 15px 25px; border-radius: 8px; font-size: 18px; font-weight: 600; }
        .payslip-section { font-weight: 600; padding: 15px 0 8px; color: #333; border-bottom: 2px solid #667eea; margin-bottom: 10px; }
        .income .value { color: #52c41a; }
        .deduction .value { color: #ff4d4f; }
    </style>
</head>
<body>
${payslipContent.outerHTML}
</body>
</html>`;

        const blob = new Blob([payslipHTML], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${emp.name}-${currentMonth}工资条.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 渲染报表
    function renderReports() {
        // 获取当月所有薪资记录
        const monthRecords = Object.values(salaryRecords).filter(r => r.month === currentMonth);
        
        // 统计数据
        let totalGross = 0;
        let totalNet = 0;
        let countWithSalary = 0;

        // 按部门分组
        const deptMap = {};

        monthRecords.forEach(record => {
            const emp = employees.find(e => e.id === record.employeeId);
            if (!emp) return;

            const { gross, net } = calculateNetSalary(record);
            totalGross += gross;
            totalNet += net;
            countWithSalary++;

            // 部门统计
            if (!deptMap[emp.department]) {
                deptMap[emp.department] = {
                    name: emp.department,
                    count: 0,
                    baseTotal: 0,
                    grossTotal: 0,
                    netTotal: 0
                };
            }
            deptMap[emp.department].count++;
            deptMap[emp.department].baseTotal += record.baseSalary;
            deptMap[emp.department].grossTotal += gross;
            deptMap[emp.department].netTotal += net;
        });

        // 更新统计卡片
        document.getElementById('total-employees').textContent = employees.length;
        document.getElementById('total-gross').textContent = `¥${formatNumber(totalGross)}`;
        document.getElementById('total-net').textContent = `¥${formatNumber(totalNet)}`;
        
        const avgSalary = countWithSalary > 0 ? totalNet / countWithSalary : 0;
        document.getElementById('avg-salary').textContent = `¥${formatNumber(avgSalary)}`;

        // 渲染部门报表
        const deptReportBody = document.getElementById('dept-report-body');
        deptReportBody.innerHTML = '';

        const depts = Object.values(deptMap);
        if (depts.length === 0) {
            deptReportBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: #999; padding: 40px;">
                        暂无薪资数据
                    </td>
                </tr>
            `;
        } else {
            depts.forEach(dept => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${dept.name}</td>
                    <td>${dept.count}人</td>
                    <td>¥${formatNumber(dept.baseTotal)}</td>
                    <td>¥${formatNumber(dept.grossTotal)}</td>
                    <td>¥${formatNumber(dept.netTotal)}</td>
                    <td>¥${formatNumber(dept.netTotal / dept.count)}</td>
                `;
                deptReportBody.appendChild(tr);
            });
        }

        // 渲染明细报表
        const detailReportBody = document.getElementById('detail-report-body');
        detailReportBody.innerHTML = '';

        if (monthRecords.length === 0) {
            detailReportBody.innerHTML = `
                <tr>
                    <td colspan="10" style="text-align: center; color: #999; padding: 40px;">
                        暂无薪资数据
                    </td>
                </tr>
            `;
        } else {
            monthRecords.forEach(record => {
                const emp = employees.find(e => e.id === record.employeeId);
                if (!emp) return;

                const { gross, net } = calculateNetSalary(record);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${emp.id}</td>
                    <td>${emp.name}</td>
                    <td>${emp.department}</td>
                    <td>¥${formatNumber(record.baseSalary)}</td>
                    <td>¥${formatNumber(record.performance)}</td>
                    <td>¥${formatNumber(record.allowance)}</td>
                    <td>¥${formatNumber(record.socialInsurance)}</td>
                    <td>¥${formatNumber(record.incomeTax)}</td>
                    <td>¥${formatNumber(gross)}</td>
                    <td>¥${formatNumber(net)}</td>
                `;
                detailReportBody.appendChild(tr);
            });
        }
    }

    // 导出报表
    function exportReport() {
        const monthRecords = Object.values(salaryRecords).filter(r => r.month === currentMonth);
        
        if (monthRecords.length === 0) {
            alert('暂无薪资数据可导出');
            return;
        }

        // 生成CSV内容
        let csv = '\uFEFF'; // BOM for UTF-8
        csv += `${currentMonth}月薪资汇总报表\n\n`;
        
        // 汇总信息
        let totalGross = 0;
        let totalNet = 0;
        monthRecords.forEach(record => {
            const { gross, net } = calculateNetSalary(record);
            totalGross += gross;
            totalNet += net;
        });

        csv += `员工总数,${employees.length}\n`;
        csv += `有薪资记录人数,${monthRecords.length}\n`;
        csv += `应发合计,${formatNumber(totalGross)}\n`;
        csv += `实发合计,${formatNumber(totalNet)}\n\n`;

        // 部门分布
        csv += '部门分布统计\n';
        csv += '部门,员工人数,基本工资总额,应发合计,实发合计,平均工资\n';

        const deptMap = {};
        monthRecords.forEach(record => {
            const emp = employees.find(e => e.id === record.employeeId);
            if (!emp) return;
            const { gross, net } = calculateNetSalary(record);
            if (!deptMap[emp.department]) {
                deptMap[emp.department] = { count: 0, baseTotal: 0, grossTotal: 0, netTotal: 0 };
            }
            deptMap[emp.department].count++;
            deptMap[emp.department].baseTotal += record.baseSalary;
            deptMap[emp.department].grossTotal += gross;
            deptMap[emp.department].netTotal += net;
        });

        Object.entries(deptMap).forEach(([deptName, data]) => {
            csv += `${deptName},${data.count},${formatNumber(data.baseTotal)},${formatNumber(data.grossTotal)},${formatNumber(data.netTotal)},${formatNumber(data.netTotal / data.count)}\n`;
        });
        csv += '\n';

        // 明细
        csv += '员工薪资明细\n';
        csv += '员工编号,姓名,部门,基本工资,绩效,津贴,社保扣款,个税,应发,实发\n';

        monthRecords.forEach(record => {
            const emp = employees.find(e => e.id === record.employeeId);
            if (!emp) return;
            const { gross, net } = calculateNetSalary(record);
            csv += `${emp.id},${emp.name},${emp.department},${formatNumber(record.baseSalary)},${formatNumber(record.performance)},${formatNumber(record.allowance)},${formatNumber(record.socialInsurance)},${formatNumber(record.incomeTax)},${formatNumber(gross)},${formatNumber(net)}\n`;
        });

        // 下载CSV
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${currentMonth}月薪资汇总报表.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 工具函数：格式化数字
    function formatNumber(num) {
        if (isNaN(num)) return '0.00';
        return Number(num).toLocaleString('zh-CN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    // 工具函数：格式化日期
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('zh-CN');
    }

    // 工具函数：下载CSV文件
    function downloadCSV(content, filename) {
        const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 工具函数：解析CSV文件
    function parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const result = [];
        
        lines.forEach(line => {
            line = line.trim();
            if (!line || line.startsWith('#')) return;
            
            // 处理可能包含逗号的引号字段
            const values = [];
            let currentValue = '';
            let inQuotes = false;
            
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                
                if (char === '"') {
                    inQuotes = !inQuotes;
                } else if (char === ',' && !inQuotes) {
                    values.push(currentValue.trim());
                    currentValue = '';
                } else {
                    currentValue += char;
                }
            }
            values.push(currentValue.trim());
            
            if (values.length > 0) {
                result.push(values);
            }
        });
        
        return result;
    }

    // ========== 员工管理批量操作 ==========

    // 导出员工模板
    function exportEmployeeTemplate() {
        let csv = '# 员工信息导入模板\n';
        csv += '# 说明：员工编号留空则自动生成，部门可选：技术部、市场部、财务部、人事部、运营部\n';
        csv += '# 格式：员工编号,姓名,部门,基本工资,入职日期\n';
        csv += '# 示例：,张三,技术部,15000,2023-03-15\n';
        csv += '员工编号,姓名,部门,基本工资,入职日期\n';
        csv += ',示例姓名,技术部,10000,2024-01-01\n';
        
        downloadCSV(csv, '员工信息导入模板.csv');
    }

    // 导出员工信息
    function exportEmployees() {
        if (employees.length === 0) {
            alert('暂无员工数据可导出');
            return;
        }

        let csv = '# 员工信息导出\n';
        csv += '# 导出时间：' + new Date().toLocaleString('zh-CN') + '\n';
        csv += '员工编号,姓名,部门,基本工资,入职日期\n';

        employees.forEach(emp => {
            csv += `${emp.id},${emp.name},${emp.department},${emp.baseSalary},${emp.joinDate}\n`;
        });

        downloadCSV(csv, '员工信息_' + currentMonth + '.csv');
    }

    // 导入员工信息
    function importEmployees(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const csvText = event.target.result;
                const rows = parseCSV(csvText);
                
                // 过滤掉注释行和标题行
                const dataRows = rows.filter(row => {
                    return row.length >= 4 && 
                           !row[0].startsWith('#') &&
                           row[0] !== '员工编号';
                });

                if (dataRows.length === 0) {
                    alert('未找到有效的员工数据，请检查CSV格式');
                    return;
                }

                let successCount = 0;
                let errorCount = 0;
                const errors = [];

                dataRows.forEach((row, index) => {
                    try {
                        // 解析行数据：员工编号,姓名,部门,基本工资,入职日期
                        const [id, name, department, baseSalaryStr, joinDate] = row;
                        
                        if (!name || !department || !baseSalaryStr || !joinDate) {
                            throw new Error('缺少必填字段');
                        }

                        const baseSalary = parseFloat(baseSalaryStr);
                        if (isNaN(baseSalary) || baseSalary < 0) {
                            throw new Error('基本工资格式错误');
                        }

                        // 验证部门
                        const validDepts = ['技术部', '市场部', '财务部', '人事部', '运营部'];
                        if (!validDepts.includes(department)) {
                            throw new Error(`部门"${department}"无效，可选：${validDepts.join('、')}`);
                        }

                        // 验证日期格式
                        if (!/^\d{4}-\d{2}-\d{2}$/.test(joinDate)) {
                            throw new Error('入职日期格式错误，应为：YYYY-MM-DD');
                        }

                        // 处理员工ID
                        let employeeId = id;
                        if (!employeeId) {
                            // 自动生成ID
                            const maxId = Math.max(0, ...employees.map(e => {
                                const num = parseInt(e.id.replace('E', ''), 10);
                                return isNaN(num) ? 0 : num;
                            }));
                            employeeId = 'E' + String(maxId + successCount + 1).padStart(3, '0');
                        } else {
                            // 检查ID是否已存在
                            const existingIndex = employees.findIndex(e => e.id === employeeId);
                            if (existingIndex !== -1) {
                                // 更新现有员工
                                employees[existingIndex] = {
                                    id: employeeId,
                                    name,
                                    department,
                                    baseSalary,
                                    joinDate
                                };
                                successCount++;
                                return;
                            }
                        }

                        // 添加新员工
                        employees.push({
                            id: employeeId,
                            name,
                            department,
                            baseSalary,
                            joinDate
                        });
                        successCount++;
                    } catch (err) {
                        errorCount++;
                        errors.push(`第${index + 1}行：${err.message}`);
                    }
                });

                saveEmployees();
                renderAll();

                let message = `导入完成：成功 ${successCount} 条`;
                if (errorCount > 0) {
                    message += `，失败 ${errorCount} 条\n\n失败详情：\n${errors.slice(0, 10).join('\n')}`;
                    if (errors.length > 10) {
                        message += `\n...等${errors.length - 10}条错误`;
                    }
                }
                alert(message);

            } catch (err) {
                alert('导入失败：' + err.message);
            }
            
            // 清空文件输入，允许再次选择同一文件
            e.target.value = '';
        };
        reader.readAsText(file, 'UTF-8');
    }

    // ========== 薪资管理批量操作 ==========

    // 导出薪资模板
    function exportSalaryTemplate() {
        let csv = '# 薪资信息导入模板\n';
        csv += '# 说明：社保扣款和个税将根据基本工资自动计算\n';
        csv += '# 格式：员工编号,绩效奖金,津贴\n';
        csv += '# 示例：E001,1500,800\n';
        csv += '员工编号,绩效奖金,津贴\n';
        
        // 添加现有员工作为示例
        employees.slice(0, 3).forEach(emp => {
            csv += `${emp.id},0,0\n`;
        });
        
        downloadCSV(csv, '薪资信息导入模板.csv');
    }

    // 导出薪资信息
    function exportSalaries() {
        const monthRecords = Object.values(salaryRecords).filter(r => r.month === currentMonth);
        
        if (monthRecords.length === 0) {
            alert('本月暂无薪资数据可导出');
            return;
        }

        let csv = `# ${currentMonth}月薪资信息导出\n`;
        csv += '# 导出时间：' + new Date().toLocaleString('zh-CN') + '\n';
        csv += '员工编号,姓名,部门,基本工资,绩效奖金,津贴,社保扣款,个税,应发工资,实发工资\n';

        monthRecords.forEach(record => {
            const emp = employees.find(e => e.id === record.employeeId);
            if (!emp) return;
            
            const { gross, net } = calculateNetSalary(record);
            csv += `${emp.id},${emp.name},${emp.department},${record.baseSalary},${record.performance},${record.allowance},${record.socialInsurance},${record.incomeTax},${gross},${net}\n`;
        });

        downloadCSV(csv, `薪资信息_${currentMonth}.csv`);
    }

    // 导入薪资信息
    function importSalaries(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const csvText = event.target.result;
                const rows = parseCSV(csvText);
                
                // 过滤掉注释行和标题行
                const dataRows = rows.filter(row => {
                    return row.length >= 3 && 
                           !row[0].startsWith('#') &&
                           row[0] !== '员工编号';
                });

                if (dataRows.length === 0) {
                    alert('未找到有效的薪资数据，请检查CSV格式');
                    return;
                }

                let successCount = 0;
                let updateCount = 0;
                let errorCount = 0;
                const errors = [];

                dataRows.forEach((row, index) => {
                    try {
                        // 解析行数据：员工编号,绩效奖金,津贴
                        const [employeeId, performanceStr, allowanceStr] = row;
                        
                        if (!employeeId) {
                            throw new Error('缺少员工编号');
                        }

                        // 检查员工是否存在
                        const emp = employees.find(e => e.id === employeeId);
                        if (!emp) {
                            throw new Error(`员工编号"${employeeId}"不存在`);
                        }

                        const performance = parseFloat(performanceStr) || 0;
                        const allowance = parseFloat(allowanceStr) || 0;

                        if (performance < 0 || allowance < 0) {
                            throw new Error('绩效奖金或津贴不能为负数');
                        }

                        // 自动计算社保和个税
                        const baseSalary = emp.baseSalary;
                        const socialInsurance = calculateSocialInsurance(baseSalary);
                        const taxableIncome = calculateTaxableIncome(baseSalary, performance, allowance, socialInsurance);
                        const incomeTax = calculateIncomeTax(taxableIncome);

                        const recordKey = `${currentMonth}_${employeeId}`;
                        
                        // 检查是否已存在
                        if (salaryRecords[recordKey]) {
                            updateCount++;
                        } else {
                            successCount++;
                        }

                        // 保存薪资记录
                        salaryRecords[recordKey] = {
                            employeeId: employeeId,
                            month: currentMonth,
                            baseSalary: baseSalary,
                            performance: performance,
                            allowance: allowance,
                            socialInsurance: socialInsurance,
                            incomeTax: incomeTax
                        };

                    } catch (err) {
                        errorCount++;
                        errors.push(`第${index + 1}行：${err.message}`);
                    }
                });

                saveSalaryRecords();
                renderReports();

                let message = `导入完成：新增 ${successCount} 条，更新 ${updateCount} 条`;
                if (errorCount > 0) {
                    message += `，失败 ${errorCount} 条\n\n失败详情：\n${errors.slice(0, 10).join('\n')}`;
                    if (errors.length > 10) {
                        message += `\n...等${errors.length - 10}条错误`;
                    }
                }
                alert(message);

            } catch (err) {
                alert('导入失败：' + err.message);
            }
            
            // 清空文件输入
            e.target.value = '';
        };
        reader.readAsText(file, 'UTF-8');
    }

    // 启动
    init();

})();
