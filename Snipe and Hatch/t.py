p='src/data.js'; s=open(p,encoding='utf8').read()
for a,b in [('cost: 350','cost: 450'),('cost: 6e3','cost: 1.4e4'),('9e4','4e5'),('1.4e6','1.1e7'),('2.4e7','3e8'),('4.5e8','8e9'),('cost: 9e9','cost: 2.2e11'),('2.2e11, dice: 7','6e12, dice: 7'),('7e12','1.8e14'),('at: 1.5e6','at: 2e6'),('at: 5e7','at: 1.5e8'),('at: 5e9','at: 5e10'),('Math.pow(11, n','Math.pow(16, n')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w',encoding='utf8').write(s)
p='src/save.js'; s=open(p,encoding='utf8').read()
s=s.replace("Math.min(1e4, 1 / Math.max(1e-6, r()))","Math.pow(Math.max(1e-6, r()), -.8)").replace("one in a hundred scores a hundred times","one in a hundred scores forty times").replace("half of all eggs score twice the luck","half of all eggs score about twice the luck")
open(p,'w',encoding='utf8').write(s)
