import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAppInfo } from "@lark-apaas/client-toolkit/hooks/useAppInfo";
import { useCurrentUserProfile } from "@lark-apaas/client-toolkit/hooks/useCurrentUserProfile";
import { getDataloom } from "@lark-apaas/client-toolkit/dataloom";
import { logger } from "@lark-apaas/client-toolkit/logger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@client/src/components/ui/dropdown-menu";
import { Package, Menu, User, LogOut, LogIn, FileText, Boxes, ClipboardList, TrendingUp, Shield } from "lucide-react";
import { useState } from "react";
import { CanRole } from "@lark-apaas/client-toolkit/auth";
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const navItems = [
  { path: "/", label: "首页", icon: TrendingUp },
  { path: "/batches", label: "批次管理", icon: Package },
  { path: "/check-tasks", label: "盘点任务", icon: ClipboardList },
  { path: "/cargo-items", label: "货物明细", icon: Boxes },
  { path: "/check-records", label: "盘点记录", icon: FileText },
];

const Layout = () => {
  const { appName } = useAppInfo();
  const userInfo = useCurrentUserProfile();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoggedIn = !!userInfo?.user_id;

  const handleLogout = async () => {
    const dataloom = await getDataloom();
    const result = await dataloom.service.session.signOut();
    if (result.error) {
      logger.error('退出登录失败:', result.error.message);
      return;
    }
    window.location.reload();
  };

  const handleLogin = async () => {
    const dataloom = await getDataloom();
    dataloom.service.session.redirectToLogin();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 顶部导航栏 - 桌面端 */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card">
        <div className="flex h-16 items-center px-4 md:px-6">
          {/* Logo 和应用名称 */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Package className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold text-foreground">
              {appName || "物流批次管理"}
            </span>
          </div>

          {/* 桌面端导航链接 */}
          <nav className="hidden md:flex items-center gap-6 ml-8">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors hover:text-primary ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* 右侧用户区域 */}
          <div className="ml-auto flex items-center gap-4">
            {/* 移动端菜单按钮 */}
            <button
              className="md:hidden p-2 rounded-md hover:bg-accent"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* 用户下拉菜单 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 p-2 rounded-full hover:bg-accent transition-colors">
                  {userInfo?.avatar ? (
                    <img
                      src={userInfo.avatar}
                      alt={userInfo.name || "用户"}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <span className="hidden md:block text-sm text-foreground">
                    {userInfo?.name || "游客"}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {isLoggedIn ? (
                  <>
                    <CanRole roles={['admin']}>
                      <DropdownMenuItem className="cursor-pointer" asChild>
                        <UniversalLink to="?openPanel=auth">
                          <Shield className="mr-2 h-4 w-4" />
                          <span>角色面板</span>
                        </UniversalLink>
                      </DropdownMenuItem>
                    </CanRole>
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>退出登录</span>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onClick={handleLogin} className="cursor-pointer">
                    <LogIn className="mr-2 h-4 w-4" />
                    <span>登录</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 移动端导航菜单 */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card">
            <nav className="flex flex-col py-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-accent ${
                      isActive
                        ? "text-primary bg-accent"
                        : "text-muted-foreground"
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* 主内容区域 */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
